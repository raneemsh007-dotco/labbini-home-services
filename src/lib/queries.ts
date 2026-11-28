import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async () => {
    const { data, error } = await supabase.from("categories").select("*").order("sort_order");
    if (error) throw error;
    return data;
  },
});

async function fetchCompanies() {
  const { data, error } = await supabase
    .from("companies")
    .select("*, categories(name, slug, icon), services(*)")
    .order("rating", { ascending: false });
  if (error) throw error;
  return data;
}

export const companiesQuery = queryOptions({ queryKey: ["companies"], queryFn: fetchCompanies });

export type CompanyWithRelations = Awaited<ReturnType<typeof fetchCompanies>>[number];

export const companyQuery = (id: string) =>
  queryOptions({
    queryKey: ["company", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("companies")
        .select("*, categories(name, slug, icon), services(*)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
