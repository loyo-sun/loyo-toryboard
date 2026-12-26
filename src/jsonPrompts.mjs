function example(kind, en) {
  const cols = [en ? "Sound" : "音效"];
  const name = en ? "Train ride" : "列车之旅";
  const ratio = "16:9";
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
export function buildInstruction(kind, en = false) {
  const project = kind === "project";
  const rules = en
    ? [
        project
          ? "Generate a complete LOYO Storyboard project from the user's brief. Set format to 'framecut' and version to 2. The root keys are format, version, project and pictures."
          : "Generate a LOYO Storyboard shot list from the user's script. Set format to 'loyo-shots' and version to 1. The root keys are format, version, name, cols and shots. Do not include a project wrapper.",
        "Return one valid JSON object only. Use double quotes, no Markdown, comments, trailing commas or explanations. Replace all example content with user material. Do not invent image links or binary data.",
        "Use a nonempty string for name. cols is an array of unique nonempty custom column names, or [] by default. For each column add a string field named c_ followed by the exact column name to every shot. Use an empty string for missing values.",
        "shots must contain at least one shot in story order. Each shot has scale (framing), text (visible action and dialogue) and prompt (additional camera, lighting and sound directions) as strings. sec is an integer from 1 to 3600. Check the requested total duration.",
        project
          ? "Inside project include name, ratio (aspect ratio string, default 16:9), brief (shared context string describing the setting and style across shots), cols, shots, assets, notes and items. Set items to [] and root pictures to {}. Omit image fields. Use unique string IDs for shots, assets and notes. Each asset needs id, type (角色, 场景 or 道具), name and text. Mention assets as @name in shot text and put their existing IDs in refs. Notes require id, title and text, with optional sid pointing to an existing shot. Use [] for empty assets, notes or refs."
          : "Set img to an empty string. Use sequential string codes starting at 01 with custom false, or custom true for user-defined codes. Use @name in text only for assets the user identifies. Do not generate asset IDs.",
        "Check all field types and references before returning JSON. Example structure only:",
      ]
    : [
        project
          ? "根据用户需求生成可导入乐悦分镜的完整项目。根对象只含 format、version、project、pictures。format 固定为字符串 “framecut”，version 固定为数字 2。"
          : "根据用户剧本生成可导入乐悦分镜的分镜列表。根对象只含 format、version、name、cols、shots。format 固定为字符串 “loyo-shots”，version 固定为数字 1。不要添加 project 外层。",
        "只输出一个合法 JSON 对象。键名和字符串用英文双引号，正确转义引号和换行。禁止 Markdown、注释、尾逗号和解释文字。根据用户需求替换全部示例内容，不编造图片地址或编码。",
        "name 为非空名称字符串。cols 是自定义列名数组，列名为非空且不重复的字符串，默认 []。每个镜头都要为每列添加 c_ 加原列名的字符串字段，无内容填空字符串。",
        "shots 按叙事顺序排列，至少一个镜头。每个镜头包含字符串 scale（景别）、text（画面动作与对白）、prompt（补充运镜、光影与声音要求）。sec 为 1 至 3600 的整数秒，按用户指定的总时长核对。",
        project
          ? "project 内必须包含 name、ratio（画幅字符串，默认 16:9）、brief（统一上下文字符串，填写全片共用的背景与风格要求）、cols、shots、assets、notes、items。items 填 []，根对象 pictures 填 {}，省略图片字段。分镜、资产和笔记各有唯一字符串 id。资产含 id、type（角色、场景或道具）、name 和 text。镜头 text 中用 @资产名，refs 填对应的已有资产 id 数组。笔记含 id、title、text，可用 sid 关联已有镜头 id。没有资产、笔记或引用时，assets、notes、refs 填 []。"
          : "每个镜头的 img 填空字符串。code 从 01 开始按顺序编号，使用字符串，custom 填布尔值 false。若用户指定镜号则保留原镜号并将 custom 设为 true。只在 text 中用 @资产名 引用用户提供的已有资产，不生成资产 id。",
        "输出前检查 JSON 可解析、字段类型正确、引用有效。以下示例仅用于说明结构：",
      ];
  return (
    rules.map((rule, i) => i + 1 + ". " + rule).join("\n\n") +
    "\n\n" +
    JSON.stringify(example(kind, en), null, 2)
  );
}
