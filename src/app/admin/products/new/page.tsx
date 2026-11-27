import React from "react";
import { CategoryService } from "@/services/category.service";
import { ProductForm } from "../ProductForm";
import { flattenCategoryTree } from "@/lib/catalog/categories";

export default async function NewProductPage() {
  const categories = flattenCategoryTree(await CategoryService.getCategories(false));
  return <ProductForm categories={categories} />;
}
