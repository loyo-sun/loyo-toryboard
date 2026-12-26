// The two file importers expect different envelopes and asset references.
export function defaultInstruction(kind, en) {
  if (kind === "project")
    return en
      ? "Turn my brief into a complete LOYO Storyboard project. Give it a descriptive title and a short creative brief. Define recurring characters, locations and props before outlining the action shot by shot. Include production notes where useful. Keep screen direction, wardrobe, lighting and pacing consistent."
      : "根据我提供的故事或创作简述，生成一个完整的乐悦分镜项目。为项目命名，提炼创作简述，先定义角色、场景和道具，再按叙事顺序设计分镜。必要时补充制作笔记。保持人物造型、动作衔接、光线和空间方位一致。";
  return en
    ? "Act as a storyboard director. Break my script into shootable shots in narrative order. Specify framing, action, dialogue and duration for each shot. Put camera movement, lighting, sound and continuity cues in prompt. Respect the requested total runtime and allow time for dialogue."
    : "请以分镜导演的视角，把我提供的剧本按叙事顺序拆成可拍摄的镜头。逐镜写明景别、主体动作、对白和时长，在 prompt 中补充运镜、光影、声音及衔接要求。为对白和动作留足时间，核对总时长。";
}
export function example(kind, p, en) {
  const cols = [...p.cols],
    name = p.name,
    ratio = p.cfg?.ratio || p.ratio || "16:9";
  const actor = en ? "Lin" : "林夏";
  const shot = {
    scale: en ? "Medium" : "中景",
    sec: 4,
    text: en ? "A passenger looks out the window." : "乘客望向窗外。",
    prompt: en
      ? "Slow push in, soft side light."
      : "镜头缓慢推进，窗边柔和侧光。",
    ...Object.fromEntries(cols.map((c) => ["c_" + c, ""])),
  };
  if (kind === "shots")
    return {
      format: "loyo-shots",
      version: 1,
      name,
      cols,
      shots: [{ code: "01", custom: false, img: "", ...shot }],
    };
  const project = {
    name,
    ratio,
    brief: en ? "A quiet journey." : "一段安静的旅程。",
    cols,
    items: [],
    notes: [],
    assets: [
      {
        id: "a1",
        name: actor,
        type: "角色",
        text: en ? "A traveler in a gray coat." : "身穿灰色大衣的旅客。",
      },
    ],
    shots: [
      {
        id: "s1",
        ...shot,
        text: "@" + actor + (en ? " looks out the window." : " 望向窗外。"),
        refs: ["a1"],
      },
    ],
  };
  return { format: "framecut", version: 2, project, pictures: {} };
}
export function buildInstruction(kind, instruction, p, en) {
  const sample = example(kind, p, en);
  const project = kind === "project";
  const ratio = p.cfg?.ratio || p.ratio || "16:9";
  const context = {
    name: p.name,
    ratio,
    brief: p.brief || "",
    ...(project ? {} : { assets: p.assets.map((a) => a.name) }),
  };
  return [
    instruction.trim(),
    (en ? "Project context" : "当前项目资料") + "\n" + JSON.stringify(context),
    en
      ? "Return exactly one valid JSON object, without Markdown or commentary. Use the example structure, replacing sample content. Include at least one shot. Use integer sec values from 1 to 3600. Keep cols and the corresponding c_ fields as strings. Never invent image data or links."
      : "只返回一个合法 JSON 对象，不要 Markdown、注释或额外说明。沿用以下结构，替换示例内容，至少生成一个镜头。sec 为 1–3600 的整数秒。cols 保存自定义列名，每个镜头的 c_列名 字段均为字符串。不要虚构图片编码或链接。",
    project
      ? en
        ? "Keep all project arrays, including empty ones. Give each shot, asset and note a unique string id. Asset type must be 角色, 场景 or 道具. Use @name in text and the matching asset IDs in refs, or [] when empty. Keep pictures empty and omit images. Notes use id, title, text and optionally sid for a shot ID."
        : "保留 project 内所有数组，空数组也要保留。分镜、资产和笔记的 id 均为唯一字符串。资产 type 只用角色、场景、道具。text 中用 @资产名，refs 填对应资产 id 数组，无引用填 []。pictures 保持空对象，省略图片。笔记含 id、title、text，可用 sid 关联镜头 id。"
      : en
        ? "Return only the shot file. Use string codes in order. Keep img empty. Refer to existing assets by @name in text. Do not include a project wrapper."
        : "只生成分镜文件，code 用顺序编号字符串，img 留空。在 text 中用 @资产名 关联已有资产。不要添加 project 外层。",
    JSON.stringify(sample, null, 2),
  ].join("\n\n");
}
