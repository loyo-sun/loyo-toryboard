// The sample lives outside the imported rows in every format.
export function shotGuide(en, format) {
  const t = (zh, eng) => (en ? eng : zh);
  const excel = format === "xlsx",
    pdf = format === "pdf";
  const fields = [
    [
      "code",
      t("镜号", "Shot"),
      t(
        "可选文本。保留前导零，留空按顺序编号。",
        "Optional text. Keep leading zeros or leave blank for automatic numbering.",
      ),
      "001",
    ],
    [
      "img",
      t("画面", "Frame"),
      excel
        ? t(
            "可选。将 PNG 或 JPEG 图片锚定在对应行的画面列，勿填链接或公式。",
            "Optional. Anchor a PNG or JPEG to the Frame column of the shot row. No URLs or formulas.",
          )
        : pdf
          ? t(
              "可选。预留画面草图位置，标明主体与构图。",
              "Optional. Sketch the subject and framing here.",
            )
          : t(
              "可选字符串。无图填空字符串。只接受完整的 data:image/png;base64, 或 data:image/jpeg;base64, 加真实图片数据。不要虚构编码、网址或文件路径。",
              "Optional string. Use an empty string unless real image data is available. Supply a full PNG or JPEG Base64 data URI, never a URL, path or invented data.",
            ),
      "",
    ],
    [
      "scale",
      t("景别", "Scale"),
      t(
        "可选文本。默认全景。支持远景、中景、近景、特写及双人中景、特写转近景等自定义景别。",
        "Optional text. Defaults to Full. Use Wide, Medium, Close-up or custom descriptions such as a two-shot.",
      ),
      t("双人中景", "Medium two-shot"),
    ],
    [
      "sec",
      t("时长（秒）", "Seconds"),
      t(
        "可选整数，1–3600，默认 4。只填数字，勿写单位、小数或时间码。",
        "Optional integer from 1 to 3600. Defaults to 4. No units, decimals or timecodes.",
      ),
      9,
    ],
    [
      "text",
      t("画面内容", "Description"),
      t(
        "建议每镜填写。用文本描述主体、动作和环境，可用 @名称 关联项目内同名资产。",
        "Recommended. Describe subject, action and setting. Use @name to reference an existing project asset.",
      ),
      t("@小林 在站台向同伴挥手。", "@Lin waves to a friend on the platform."),
    ],
    [
      "prompt",
      t("补充提示词", "Additional prompt"),
      t(
        "可选文本。补充运镜、光影、节奏和声音。关闭自动生成后，仅输出手填提示词。",
        "Optional text for camera, lighting, rhythm and sound. With auto-generation off, only manual prompts are used.",
      ),
      t(
        "缓慢推镜，暖色逆光，远处传来汽笛声。",
        "Slow push-in, warm backlight, distant whistle.",
      ),
    ],
  ];
  const custom = excel
    ? t(
        "自定义列使用第 1 行的原列名，每格填写文本。若需新增，在隐藏列 _loyo 前插入列并填写唯一列名。",
        "Use the original headers and text values. Add uniquely named columns before the hidden _loyo column.",
      )
    : pdf
      ? t(
          "自定义信息在画面内容下按列名记录，例如「时间码 00:00–00:09」。",
          "Record extra fields under Description, e.g. Timecode 00:00–00:09.",
        )
      : t(
          'cols 为不重复的非空列名字符串数组，无自定义列填 []。每镜使用 "c_列名" 作为键，值为字符串。例如 cols 为 ["时间码"] 时，填写 "c_时间码": "00:00–00:09"。',
          'cols is an array of unique nonblank column names or []. Use string fields named c_<column> in each shot. For cols ["Timecode"], use "c_Timecode": "00:00–00:09".',
        );
  const instructions = excel
    ? t(
        "只填写第一张表，从第 2 行起每行一个镜头，按顺序追加。保留表头、列顺序和隐藏列。完整提示词列留空。",
        "Fill the first sheet from row 2, one shot per row in order. Keep the headers, order and hidden column. Leave Full prompt blank.",
      )
    : pdf
      ? t(
          "每行一个镜头，按时间顺序记录。此页仅供参考。PDF 回导只读取原文件的内嵌数据，手写内容和批注无法回导。",
          "One shot per row in time order. PDF import reads embedded data only. Handwriting and annotations cannot be imported.",
        )
      : t(
          '只输出一个 UTF-8 JSON 对象，使用双引号，不加 Markdown 代码围栏、注释、尾逗号或解释。保留 format 为 "loyo-shots"、version 为数字 1、cols 和 shots。name 可留空。输出时删除 _guide，示例不要作为正式镜头。',
          'Return one UTF-8 JSON object with double quotes. No Markdown, comments, trailing commas or explanations. Keep format "loyo-shots", numeric version 1, cols and shots. name may be empty. Omit _guide and do not import the example.',
        );
  const rows = t(
    "至少填写一个镜头，每镜至少有一项非空。空行跳过，导入按原顺序追加。",
    "Provide at least one shot with a nonempty field. Blank rows are skipped. Shots append in order.",
  );
  return { fields, custom, instructions, rows };
}
export function blankShotTemplate(data, en) {
  const { fields, custom, instructions, rows } = shotGuide(en, "json");
  const extra = data.cols.map((c) => ["c_" + c, ""]);
  return {
    ...data,
    _guide: {
      output: instructions,
      shots:
        (en
          ? "shots must be an array of objects, one per shot. All fields except sec are strings. Use empty strings for missing text. Escape quotes and newlines. "
          : "shots 必须是对象数组，每个对象对应一个镜头。除 sec 外，镜头字段均为字符串，空文本填空字符串。引号和换行须转义。") +
        rows,
      cols: custom,
      fields: Object.fromEntries(
        fields.map(([key, label, rule]) => [key, label + " · " + rule]),
      ),
      example: Object.fromEntries([
        ...fields.map(([key, , , value]) => [key, value]),
        ...extra,
      ]),
    },
    shots: [
      Object.fromEntries([...fields.map(([key]) => [key, ""]), ...extra]),
    ],
  };
}
export function guideRows(en, format, keys) {
  const { fields, custom, instructions, rows } = shotGuide(en, format);
  return [
    en ? ["Field", "Output rules", "Example"] : ["字段", "输出规范", "示例"],
    [en ? "Getting started" : "填写方式", instructions, ""],
    [en ? "Shots" : "镜头顺序", rows, ""],
    ...fields
      .filter(([key]) => !keys || keys.includes(key))
      .map(([key, label, rule, value]) => [
        label + " · " + key,
        rule,
        String(value),
      ]),
    ...(keys?.includes("fullPrompt")
      ? [
          [
            en ? "Full prompt" : "完整提示词",
            en
              ? "Computed on export. If selected alone, it imports as manual text."
              : "导出时生成。未选补充提示词时，回导为手填文本。",
            "",
          ],
        ]
      : []),
    ...(!keys || keys.some((k) => k.startsWith("c_"))
      ? [[en ? "Custom columns" : "自定义列", custom, ""]]
      : []),
  ];
}
