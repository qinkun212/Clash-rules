function main(config) {

  // ==================================================
  // Clash Verge Rev - AI 独立分流
  //
  // 🤖 ChatGPT
  // 💎 Gemini
  // 🟠 Claude
  // 🧠 AI Other
  // 📺 YouTube（复用机场已有分组，否则新建）
  // Google 普通服务走原机场默认代理，不新建 Google 分组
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

  // ==================================================
  // 2. 读取现有策略组
  // ==================================================

  config["proxy-groups"] = config["proxy-groups"] || [];

  const aiGroupNames = [
    "🤖 ChatGPT",
    "💎 Gemini",
    "🟠 Claude",
    "🧠 AI Other"
  ];

  config["proxy-groups"] = config["proxy-groups"].filter(
    group => !aiGroupNames.includes(group.name)
  );

  // ==================================================
  // 3. 迁移机场原来的 OpenAi
  // ==================================================

  const OLD_OPENAI_GROUP = "🤖 OpenAi";
  const NEW_OPENAI_GROUP = "🤖 ChatGPT";

  for (const group of config["proxy-groups"]) {
    if (Array.isArray(group.proxies)) {
      group.proxies = group.proxies.map(proxy =>
        proxy === OLD_OPENAI_GROUP
          ? NEW_OPENAI_GROUP
          : proxy
      );
    }
  }

  config["proxy-groups"] = config["proxy-groups"].filter(
    group => group.name !== OLD_OPENAI_GROUP
  );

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
      name: "💎 Gemini",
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

  // YouTube：复用已有名称，保留其他规则对该组的引用。
  // 改用所有非游戏实际节点，不限制地区，不保留可能绕过过滤的嵌套组。
  const existingYouTube = config["proxy-groups"].find(group =>
    /youtube|油管|油土鳖|油土鱉/i.test(group.name) &&
    !/music|音乐|音樂|游戏|遊戲|gaming/i.test(group.name)
  );
  const youtubeName = existingYouTube ? existingYouTube.name : "📺 YouTube";
  const youtubeGroup = {
    name: youtubeName,
    type: "select",
    "include-all": true,
    "exclude-filter": aiNodeExcludeFilter
  };
  if (existingYouTube) {
    config["proxy-groups"] = config["proxy-groups"].map(group =>
      group.name === youtubeName ? youtubeGroup : group
    );
  } else {
    aiGroups.push(youtubeGroup);
  }

  // Google 默认出口：优先复用常见的机场手动代理组，否则采用原 MATCH 的有效代理策略。
  // 找不到可靠目标时保留原机场规则，不创建额外 Google 分组。
  const originalGroups = config["proxy-groups"];
  const defaultGroup = originalGroups.find(group =>
    /^(?:[^\p{L}\p{N}]*)(?:代理|默认代理|節點選擇|节点选择|手动选择|手動選擇|proxy|proxies|proxy select|manual|default proxy)$/iu.test(group.name.trim())
  );
  const matchRule = (config["rules"] || []).find(rule =>
    typeof rule === "string" && /^MATCH,/.test(rule)
  );
  const matchTarget = matchRule ? matchRule.split(",")[1].trim() : "";
  const knownTargets = originalGroups.map(group => group.name)
    .concat((config.proxies || []).map(proxy => proxy.name));
  const defaultTarget = defaultGroup ? defaultGroup.name :
    (knownTargets.includes(matchTarget) &&
     !/google|youtube|chatgpt|openai|gemini|claude|ai other/i.test(matchTarget)
      ? matchTarget : "");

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
    "DOMAIN,gemini.google.com,💎 Gemini",
    "DOMAIN,aistudio.google.com,💎 Gemini",
    "DOMAIN,generativelanguage.googleapis.com,💎 Gemini",
    "DOMAIN,robinfrontend-pa.googleapis.com,💎 Gemini",
    "DOMAIN-SUFFIX,geller-pa.googleapis.com,💎 Gemini",
    "DOMAIN,alkalicore-pa.clients6.google.com,💎 Gemini",
    "DOMAIN,cloudcode-pa.googleapis.com,💎 Gemini",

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

    // AI 专属域名先于共享域名；Claude 登录不被 OpenAI 的 auth0.com 抢占。
    ...["DOMAIN-SUFFIX,youtube.com","DOMAIN-SUFFIX,youtu.be","DOMAIN-SUFFIX,googlevideo.com","DOMAIN-SUFFIX,ytimg.com","DOMAIN-SUFFIX,youtube-nocookie.com","DOMAIN,youtubei.googleapis.com","DOMAIN,youtube.googleapis.com","DOMAIN,youtubeembeddedplayer.googleapis.com"].map(rule => rule + "," + youtubeName),

    // 通用 Google API（Gemini 上游集合包含 apis.google.com）。
    ...(defaultTarget ? ["DOMAIN-SUFFIX,apis.google.com," + defaultTarget] : []),
    "RULE-SET,AI-Gemini,💎 Gemini",

    // YouTube 专属及上游覆盖，先于普通 Google。
    "RULE-SET,AI-YouTube," + youtubeName,

    // 普通 Google 服务跟随原机场默认出口；保留机场已有 Google 组，不新建。
    ...(defaultTarget ? ["google.com","googleapis.com","gstatic.com","googleusercontent.com","gmail.com","googlemail.com","google.co.jp","google.com.hk","google.com.tw","google.com.sg","google.co.kr","google.co.uk","google.de","google.fr","google.cn"]
      .map(domain => "DOMAIN-SUFFIX," + domain + "," + defaultTarget) : []),

    // 共享第三方和兜底规则最后匹配。
    "RULE-SET,AI-Claude,🟠 Claude",
    "RULE-SET,AI-OpenAI,🤖 ChatGPT"
  ];

  // ==================================================
  // 7. 机场原有规则
  // ==================================================

  let oldRules = config["rules"] || [];

  // ==================================================
  // 8. 旧 OpenAi 规则迁移
  // ==================================================

  oldRules = oldRules.map(rule => {
    if (typeof rule !== "string") {
      return rule;
    }

    return rule.replace(
      /,🤖 OpenAi(?=,|$)/g,
      ",🤖 ChatGPT"
    );
  });

  // ==================================================
  // 9. AI 规则置顶
  // ==================================================

  config["rules"] =
    aiRules.concat(oldRules);

  return config;
}
