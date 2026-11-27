import type { Metadata } from "next";
import { HomepageDesigner } from "./HomepageDesigner";

export const metadata: Metadata = { title: "Homepage Designer" };

export default function HomepageDesignerPage() {
  return <HomepageDesigner />;
}
