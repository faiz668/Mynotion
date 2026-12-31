const landingConfigModule = require("../../themes/landing/config");
const LANDING_CONFIG = landingConfigModule.default || landingConfigModule;
const starterConfigModule = require("../../themes/starter/config");
const STARTER_CONFIG = starterConfigModule.default || starterConfigModule;

describe("ExternalPlugins Knowledge Graph Theme Isolation", () => {
  it("verifies production themes/landing/config exports LANDING_KNOWLEDGE_GRAPH_ENABLE as false", () => {
    expect(LANDING_CONFIG).toBeDefined();
    expect(LANDING_CONFIG.LANDING_KNOWLEDGE_GRAPH_ENABLE).toBe(false);
  });

  it("verifies production themes/starter/config exports STARTER_KNOWLEDGE_GRAPH_ENABLE as false", () => {
    expect(STARTER_CONFIG).toBeDefined();
    expect(STARTER_CONFIG.STARTER_KNOWLEDGE_GRAPH_ENABLE).toBe(false);
  });

  const resolveGraphEnable = ({ theme, NOTION_CONFIG, THEME_CONFIG }) => {
    const currentTheme = theme || NOTION_CONFIG?.THEME || "starter";
    const isStarterTheme = currentTheme === "starter";
    const isLandingTheme = currentTheme === "landing";
    const STARTER_KNOWLEDGE_GRAPH_ENABLE =
      NOTION_CONFIG?.STARTER_KNOWLEDGE_GRAPH_ENABLE ?? STARTER_CONFIG?.STARTER_KNOWLEDGE_GRAPH_ENABLE ?? false;
    const LANDING_KNOWLEDGE_GRAPH_ENABLE =
      NOTION_CONFIG?.LANDING_KNOWLEDGE_GRAPH_ENABLE ?? THEME_CONFIG?.LANDING_KNOWLEDGE_GRAPH_ENABLE ?? LANDING_CONFIG?.LANDING_KNOWLEDGE_GRAPH_ENABLE ?? false;
    const GLOBAL_KNOWLEDGE_GRAPH_ENABLE =
      NOTION_CONFIG?.KNOWLEDGE_GRAPH_ENABLE ?? false;

    if (isStarterTheme) return STARTER_KNOWLEDGE_GRAPH_ENABLE;
    if (isLandingTheme) return LANDING_KNOWLEDGE_GRAPH_ENABLE;
    return GLOBAL_KNOWLEDGE_GRAPH_ENABLE;
  };

  it("1. should keep knowledge graph enabled on way.one2agi.com (heo theme)", () => {
    const result = resolveGraphEnable({
      theme: "heo",
      NOTION_CONFIG: { KNOWLEDGE_GRAPH_ENABLE: true }
    });
    expect(result).toBe(true);
  });

  it("2. should disable knowledge graph on clipper.one2agi.com (landing theme) by default even if global is true", () => {
    const result = resolveGraphEnable({
      theme: "landing",
      NOTION_CONFIG: { KNOWLEDGE_GRAPH_ENABLE: true }
    });
    expect(result).toBe(false);
  });

  it("3. should keep knowledge graph disabled on www.one2agi.com (starter theme)", () => {
    const result = resolveGraphEnable({
      theme: "starter",
      NOTION_CONFIG: { KNOWLEDGE_GRAPH_ENABLE: true }
    });
    expect(result).toBe(false);
  });

  it("4. should allow clipper.one2agi.com to opt-in via Notion config table explicitly", () => {
    const result = resolveGraphEnable({
      theme: "landing",
      NOTION_CONFIG: {
        KNOWLEDGE_GRAPH_ENABLE: true,
        LANDING_KNOWLEDGE_GRAPH_ENABLE: true
      }
    });
    expect(result).toBe(true);
  });
});
