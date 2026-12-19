import React, { useLayoutEffect, useRef, useState } from "react";
import { Editor, Extension, markInputRule } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import Image from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";

function markdownDoc(editor, text) {
  // Treat raw HTML as text, as the read-only Markdown view does not run HTML.
  return editor.markdown.parse(text.replace(/<(?=\/?[a-z!])/gi, "&lt;"));
}
function titleNode(title) {
  return {
    type: "heading",
    attrs: { level: 1 },
    content: title ? [{ type: "text", text: title }] : [],
  };
}
function splitNote(editor) {
  const blocks = editor.getJSON().content || [];
  const first = blocks[0];
  const title =
    first?.type === "heading" && first.attrs.level === 1
      ? blocks
          .shift()
          .content?.map((n) => n.text || "")
          .join("") || ""
      : "";
  const text = editor.markdown.serialize({ type: "doc", content: blocks });
  return { title, text };
}

export function NoteEditor({
  note,
  onChange,
  mentions,
  titleLabel,
  bodyLabel,
}) {
  const host = useRef(null),
    live = useRef(),
    picker = useRef(null);
  live.current = { note, onChange, mentions };
  const [popup, setPopup] = useState(null);
  useLayoutEffect(() => {
    const initial = live.current.note;
    function show(next) {
      picker.current = next;
      setPopup(next);
    }
    function choose(idx) {
      const selected = picker.current;
      if (!selected) return;
      const { from, to, rows } = selected;
      show(null);
      editor
        .chain()
        .focus()
        .insertContentAt(
          { from, to },
          { type: "text", text: "@" + rows[idx].value + " " },
        )
        .run();
    }
    function suggest({ editor: ed }) {
      const { empty, $from, from } = ed.state.selection;
      const match =
        empty &&
        !$from.parent.type.spec.code &&
        /@([^\s/@＠]*)$/.exec(
          $from.parent.textBetween(0, $from.parentOffset, "", " "),
        );
      if (!match) {
        if (picker.current) show(null);
        return;
      }
      const rows = live.current.mentions.filter((a) =>
        (a.value + " " + a.path).toLowerCase().includes(match[1].toLowerCase()),
      );
      if (!rows.length) {
        show(null);
        return;
      }
      const pos = ed.view.coordsAtPos(from);
      const bounds = host.current.getBoundingClientRect();
      show({
        rows,
        from: from - match[0].length,
        to: from,
        idx: 0,
        choose,
        left: Math.max(0, Math.min(bounds.width - 300, pos.left - bounds.left)),
        top: pos.bottom - bounds.top + 6,
        above: pos.bottom > innerHeight - 285,
      });
    }
    const editor = new Editor({
      element: host.current,
      injectCSS: false,
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3, 4] },
          link: { openOnClick: false },
          underline: false,
          trailingNode: false,
        }),
        Extension.create({
          name: "inlineBold",
          addInputRules() {
            // Chinese text often has no space before a bold span.
            return [
              markInputRule({
                find: /(?<=\S)(\*\*([^*]+)\*\*)$/,
                type: this.editor.schema.marks.bold,
              }),
            ];
          },
        }),
        TaskList,
        TaskItem.configure({ nested: true }),
        Image.configure({ inline: true, allowBase64: true }),
        Markdown,
      ],
      editorProps: {
        attributes: {
          class: "notePage",
          role: "textbox",
          "aria-multiline": "true",
          "aria-label": bodyLabel,
        },
        handleKeyDown(view, e) {
          const pop = picker.current;
          if (!pop || e.isComposing || view.composing) return false;
          if (e.key === "Escape") {
            e.stopPropagation();
            show(null);
            return true;
          }
          if (e.key === "Enter" || e.key === "Tab") {
            choose(pop.idx);
            return true;
          }
          if (["ArrowDown", "ArrowUp"].includes(e.key)) {
            show({
              ...pop,
              idx:
                (pop.idx + (e.key === "ArrowDown" ? 1 : -1) + pop.rows.length) %
                pop.rows.length,
            });
            return true;
          }
          return false;
        },
        handleTextInput(view, from, to, value) {
          if (value !== " " || view.composing || from !== to) return false;
          const pos = view.state.doc.resolve(from);
          const before = pos.parent.textBetween(0, pos.parentOffset);
          if (
            pos.depth === 1 &&
            pos.index(0) === 0 &&
            pos.parent.type.name === "heading" &&
            before === "#"
          ) {
            return editor.commands.deleteRange({ from: from - 1, to });
          }
          // "- " already became a bullet before the user typed "[ ] ".
          if (!/^\[[ xX]\]$/.test(before) || !editor.isActive("bulletList"))
            return false;
          editor
            .chain()
            .deleteRange({ from: from - 3, to })
            .liftListItem("listItem")
            .toggleTaskList()
            .updateAttributes("taskItem", { checked: before[1] !== " " })
            .run();
          return true;
        },
        handlePaste(view, event) {
          const text = event.clipboardData?.getData("text/plain");
          if (
            !text ||
            view.composing ||
            !/(^|\n)(?:#{1,4} |[-*+] |\d+\. |>|\[ \] )|\*\*.+?\*\*|\n/.test(
              text,
            )
          )
            return false;
          const doc = markdownDoc(editor, text);
          if (!doc.content?.length) return false;
          if (
            editor.isEmpty ||
            view.state.selection.to - view.state.selection.from ===
              view.state.doc.content.size
          ) {
            return editor.commands.setContent(doc);
          }
          return editor.commands.insertContent(doc.content);
        },
      },
      onUpdate({ editor: ed }) {
        const next = splitNote(ed);
        live.current.onChange(next);
      },
      onTransaction: suggest,
      onBlur() {
        if (picker.current) show(null);
      },
    });
    const body = markdownDoc(editor, initial.text || "").content || [];
    const blocks = [titleNode(initial.title), ...body];
    editor
      .chain()
      .setContent({ type: "doc", content: blocks }, { emitUpdate: false })
      .setMeta("addToHistory", false)
      .run();
    editor.commands.focus("start", { scrollIntoView: false });
    return () => {
      picker.current = null;
      editor.destroy();
    };
  }, [note.id]);
  useLayoutEffect(() => {
    host.current
      .querySelector("[aria-selected=true]")
      ?.scrollIntoView({ block: "nearest" });
  }, [popup?.idx]);
  return (
    <div
      className="docEdit"
      ref={host}
      style={{
        "--note-title": JSON.stringify(titleLabel),
        "--note-body": JSON.stringify(bodyLabel),
      }}
    >
      {popup && (
        <div
          className="noteSuggestions"
          role="listbox"
          style={{
            left: popup.left,
            top: popup.top,
            transform: popup.above
              ? "translateY(calc(-100% - 40px))"
              : undefined,
          }}
        >
          {popup.rows.map((item, i) => (
            <button
              type="button"
              role="option"
              aria-selected={i === popup.idx}
              key={i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => popup.choose(i)}
            >
              <strong>@{item.value}</strong>
              <small>{item.path}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
