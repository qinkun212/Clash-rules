function main(config) {

  // ==================================================
  // Clash Verge Rev - AI 独立分流
  //
  // 🤖 ChatGPT
  // 🌐 Google / Gemini（含 YouTube、Gmail、Drive 等）
  // 🟠 Claude
  // 🧠 AI Other
  // Google 生态共用同一节点，其他流量沿用机场默认规则
  //
  // AI 节点显示：
  // 🇺🇸 美国
  // 🇯🇵 日本
  // 🇸🇬 新加坡
  // 🇹🇼 台湾
  // ==================================================

  // ==================================================
  // 1. AI 远程托管规则
  // ==================================================

  config["rule-providers"] = config["rule-providers"] || {};

  config["rule-providers"]["AI-OpenAI"] = {
    type: "http",
    behavior: "classical",
    url: "https://cdn.jsdelivr.net/gh/blackmatrix7/ios_rule_script@master/rule/Clash/OpenAI/OpenAI.yaml",
    path: "./ruleset/ai/OpenAI.yaml",
    interval: 86400
  };

  config["rule-providers"]["AI-Gemini"] = {
    type: "http",
    behavior: "classical",
    url: "https://cdn.jsdelivr.net/gh/blackmatrix7/ios_rule_script@master/rule/Clash/Gemini/Gemini.yaml",
    path: "./ruleset/ai/Gemini.yaml",
    interval: 86400
  };

  config["rule-providers"]["AI-Claude"] = {
    type: "http",
    behavior: "classical",
    url: "https://cdn.jsdelivr.net/gh/blackmatrix7/ios_rule_script@master/rule/Clash/Claude/Claude.yaml",
    path: "./ruleset/ai/Claude.yaml",
    interval: 86400
  };

  config["rule-providers"]["AI-YouTube"] = {
    type: "http",
    behavior: "classical",
    url: "https://cdn.jsdelivr.net/gh/blackmatrix7/ios_rule_script@master/rule/Clash/YouTube/YouTube.yaml",
    path: "./ruleset/ai/YouTube.yaml",
    interval: 86400
  };

  config["rule-providers"]["AI-Google"] = {
    type: "http",
    behavior: "classical",
    url: "https://cdn.jsdelivr.net/gh/blackmatrix7/ios_rule_script@master/rule/Clash/Google/Google.yaml",
    path: "./ruleset/ai/Google.yaml",
    interval: 86400
  };

  // ==================================================
  // 2. 读取现有策略组
  // ==================================================

  config["proxy-groups"] = config["proxy-groups"] || [];

  const googleGroup = "🌐 Google / Gemini";
  const aiGroupNames = ["🤖 ChatGPT", googleGroup, "🟠 Claude", "🧠 AI Other"];

  // Merge only explicitly named Google/Gemini/YouTube groups.
  // Redirect references before replacing groups to avoid dangling targets.
  const aliases = new Map([
    ["🤖 OpenAi", "🤖 ChatGPT"],
    ["💎 Gemini", googleGroup],
    ["📺 YouTube", googleGroup]
  ]);
  for (const g of config["proxy-groups"]) {
    const label = g.name.trim().replace(/^[^A-Za-z\u4e00-\u9fff]+/, "").trim();
    if (/^(?:google|gemini|google\s*[/&+]\s*gemini|youtube(?:\s*music)?|谷歌|油管|油土鳖|油土鱉)$/i.test(label)) {
      if (g.name !== googleGroup) aliases.set(g.name, googleGroup);
    }
  }
  const remap = name => aliases.get(name) || name;
  const remapRule = rule => {
    if (typeof rule !== "string") return rule;
    // Policy is the last field, or the field before trailing rule options.
    const parts = rule.split(",");
    let i = parts.length - 1;
    while (i > 1 && /^(?:no-resolve|src|dst|tcp|udp)$/i.test(parts[i].trim())) i--;
    if (i > 0 && aliases.has(parts[i].trim())) {
      parts[i] = remap(parts[i].trim());
      return parts.join(",");
    }
    return rule;
  };
  config["proxy-groups"] = config["proxy-groups"]
    .filter(g => !aiGroupNames.includes(g.name) && !aliases.has(g.name))
    .map(g => {
      if (Array.isArray(g.proxies)) {
        g.proxies = Array.from(new Set(g.proxies.map(remap)));
      }
      return g;
    });
  // Preserve references in sub-rules and dialer-proxy if present.
  if (config["sub-rules"] && typeof config["sub-rules"] === "object") {
    for (const key of Object.keys(config["sub-rules"])) {
      if (Array.isArray(config["sub-rules"][key])) {
        config["sub-rules"][key] = config["sub-rules"][key].map(remapRule);
      }
    }
  }
  for (const p of config.proxies || []) {
    if (typeof p["dialer-proxy"] === "string") p["dialer-proxy"] = remap(p["dialer-proxy"]);
  }

  // ==================================================
  // 4. AI 节点过滤
  // 美国 / 日本 / 新加坡 / 台湾
  // 排除游戏 / GAME / Gaming 专线
  // ==================================================

  const aiNodeFilter =
    "(?i)(" +
    "🇺🇸|" +
    "美国|" +
    "美國|" +
    "United States|" +
    "USA|" +
    "\\bUS[0-9]*\\b|" +

    "🇯🇵|" +
    "日本|" +
    "Japan|" +
    "JPN|" +
    "东京|" +
    "東京|" +
    "大阪|" +
    "\\bJP[0-9]*\\b|" +

    "🇸🇬|" +
    "新加坡|" +
    "狮城|" +
    "獅城|" +
    "Singapore|" +
    "\\bSG[0-9]*\\b|" +

    "🇹🇼|" +
    "台湾|" +
    "台灣|" +
    "臺灣|" +
    "Taiwan|" +
    "台北|" +
    "臺北|" +
    "高雄|" +
    "\\bTW[0-9]*\\b" +
    ")";

  // 排除游戏线路（例如：GAME 台湾｜游戏专用）
  const aiNodeExcludeFilter = "(?i)(game|gaming|游戏|遊戲)";

  // ==================================================
  // 5. 创建 AI 策略组
  // ==================================================

  const aiGroups = [
    {
      name: "🤖 ChatGPT",
      type: "select",
      "include-all": true,
      filter: aiNodeFilter,
      "exclude-filter": aiNodeExcludeFilter
    },
    {
      name: googleGroup,
      type: "select",
      "include-all": true,
      filter: aiNodeFilter,
      "exclude-filter": aiNodeExcludeFilter
    },
    {
      name: "🟠 Claude",
      type: "select",
      "include-all": true,
      filter: aiNodeFilter,
      "exclude-filter": aiNodeExcludeFilter
    },
    {
      name: "🧠 AI Other",
      type: "select",
      "include-all": true,
      filter: aiNodeFilter,
      "exclude-filter": aiNodeExcludeFilter
    }
  ];

  config["proxy-groups"] =
    aiGroups.concat(config["proxy-groups"]);

  // ==================================================
  // 6. AI 分流规则
  // ==================================================

  const aiRules = [
    // ChatGPT / OpenAI
    "DOMAIN-SUFFIX,chatgpt.com,🤖 ChatGPT",
    "DOMAIN-SUFFIX,openai.com,🤖 ChatGPT",
    "DOMAIN-SUFFIX,oaistatic.com,🤖 ChatGPT",
    "DOMAIN-SUFFIX,oaiusercontent.com,🤖 ChatGPT",
    "DOMAIN-SUFFIX,sora.com,🤖 ChatGPT",

    // Gemini
    "DOMAIN,gemini.google.com,🌐 Google / Gemini",
    "DOMAIN,aistudio.google.com,🌐 Google / Gemini",
    "DOMAIN,generativelanguage.googleapis.com,🌐 Google / Gemini",
    "DOMAIN,robinfrontend-pa.googleapis.com,🌐 Google / Gemini",
    "DOMAIN-SUFFIX,geller-pa.googleapis.com,🌐 Google / Gemini",
    "DOMAIN,alkalicore-pa.clients6.google.com,🌐 Google / Gemini",
    "DOMAIN,cloudcode-pa.googleapis.com,🌐 Google / Gemini",

    // Claude
    "DOMAIN-SUFFIX,claude.ai,🟠 Claude",
    "DOMAIN-SUFFIX,claude.com,🟠 Claude",
    "DOMAIN-SUFFIX,anthropic.com,🟠 Claude",
    "DOMAIN,anthropic.auth0.com,🟠 Claude",
    "DOMAIN,bridge.claudeusercontent.com,🟠 Claude",
    "DOMAIN-SUFFIX,claudeusercontent.com,🟠 Claude",
    "DOMAIN-SUFFIX,clau.de,🟠 Claude",
    "DOMAIN-SUFFIX,claudemcpclient.com,🟠 Claude",
    "DOMAIN-SUFFIX,claudemcpcontent.com,🟠 Claude",
    "DOMAIN,servd-anthropic-website.b-cdn.net,🟠 Claude",
    "DOMAIN,anthropic.com.cdn.cloudflare.net,🟠 Claude",

    // Grok / xAI
    "DOMAIN-SUFFIX,grok.com,🧠 AI Other",
    "DOMAIN-SUFFIX,x.ai,🧠 AI Other",

    // Perplexity
    "DOMAIN-SUFFIX,perplexity.ai,🧠 AI Other",
    "DOMAIN-SUFFIX,pplx.ai,🧠 AI Other",

    // Cursor
    "DOMAIN-SUFFIX,cursor.com,🧠 AI Other",
    "DOMAIN-SUFFIX,cursor.sh,🧠 AI Other",

    // Microsoft / GitHub Copilot
    "DOMAIN,copilot.microsoft.com,🧠 AI Other",
    "DOMAIN-SUFFIX,githubcopilot.com,🧠 AI Other",

    // Google / Gemini / YouTube share a single egress.
    ...["youtube.com","youtu.be","googlevideo.com","ytimg.com","youtube-nocookie.com",
        "youtubei.googleapis.com","youtube.googleapis.com","youtubeembeddedplayer.googleapis.com",
        "apis.google.com","google.com","googleapis.com","gstatic.com","googleusercontent.com",
        "gmail.com","googlemail.com","google.co.jp","google.com.hk","google.com.tw",
        "google.com.sg","google.co.kr","google.co.uk","google.de","google.fr","google.cn",
        "ggpht.com","gvt1.com","gvt2.com","1e100.net","google.dev","google","goog","deepmind.com",
        "googleadservices.com","google-analytics.com","doubleclick.net","recaptcha.net"]
      .map(domain => "DOMAIN-SUFFIX," + domain + "," + googleGroup),
    "RULE-SET,AI-Gemini," + googleGroup,
    "RULE-SET,AI-YouTube," + googleGroup,
    "RULE-SET,AI-Google," + googleGroup,

    // 共享第三方和兜底规则最后匹配。
    "RULE-SET,AI-Claude,🟠 Claude",
    "RULE-SET,AI-OpenAI,🤖 ChatGPT"
  ];

  // ==================================================
  // 7. 保留原规则并迁移旧策略组引用
  // ==================================================
  const oldRules = (config["rules"] || []).map(remapRule);

  // ==================================================
  // 9. AI 规则置顶
  // ==================================================

  config["rules"] =
    aiRules.concat(oldRules);

  return config;
}
