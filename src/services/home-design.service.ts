import { RepositoryFactory } from "@/repositories/repository.factory";
import { defaultHomeDesign, homeDesignSchema, resolveHomeDesign, type HomeDesign } from "@/theme/home-design";

/** Settings key the Homepage Designer writes. */
export const HOME_DESIGN_KEY = "home_design";

export class HomeDesignService {
  /**
   * The live homepage design. Any read failure falls back to the built-in
   * design: a database hiccup must never blank the storefront's home page.
   */
  static async get(): Promise<HomeDesign> {
    try {
      const stored = await RepositoryFactory.getSettingsRepository().getByKey(HOME_DESIGN_KEY);
      return resolveHomeDesign(stored?.value);
    } catch (error) {
      console.error("[HomeDesignService] Could not read the home design:", error);
      return defaultHomeDesign();
    }
  }

  /** Validate and publish. Throws a ZodError the API turns into a message. */
  static async save(input: unknown): Promise<HomeDesign> {
    const design = homeDesignSchema.parse(input);
    await RepositoryFactory.getSettingsRepository().updateSetting(
      HOME_DESIGN_KEY,
      design,
      "Homepage Designer: hero slides, banners and photos"
    );
    return design;
  }
}
