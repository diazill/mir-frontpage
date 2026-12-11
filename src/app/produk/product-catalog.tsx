"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CategoryIcon, ChevronDownIcon, CloseIcon, FilterIcon, SearchIcon } from "@/components/icons";
import ProductCard, { ProductGrid, type ProductCardData } from "@/components/product-card";
import type { FacetOption } from "@/lib/catalog-view";
import { formatPrice } from "@/lib/format";
import { inStockFirst, matchesQuery, normalizeQuery } from "@/lib/search";

type SortOrder = "featured" | "price-asc" | "price-desc";

// Four rows of the widest (5-column) grid.
const PRODUCTS_PER_BATCH = 20;

const SORT_LABELS: Record<SortOrder, string> = {
  featured: "Urutan toko",
  "price-asc": "Harga terendah",
  "price-desc": "Harga tertinggi",
};

/**
 * Resolves a filter value from the URL to an option slug. Older links used
 * names (?category=Kucing); those are matched by name. "Semua" means none.
 * Unknown values are kept as-is so the shopper sees "0 produk" and a chip to
 * clear, instead of a filter silently ignored.
 */
function resolveFacet(raw: string | null, options: FacetOption[]) {
  if (!raw || raw === "Semua") return "";
  const lower = raw.toLocaleLowerCase("id-ID");
  return (
    options.find((option) => option.value === raw)?.value ??
    options.find((option) => option.label.toLocaleLowerCase("id-ID") === lower)?.value ??
    raw
  );
}

function readSort(value: string | null): SortOrder {
  return value === "price-asc" || value === "price-desc" ? value : "featured";
}


export type { FacetOption };

type FilterPanelProps = {
  idPrefix: string;
  category: string;
  brand: string;
  categories: FacetOption[];
  brands: FacetOption[];
  totalCount: number;
  priceRange: { min: number; max: number };
  minPrice: number | null;
  maxPrice: number | null;
  onlyInStock: boolean;
  onOnlyInStock: (value: boolean) => void;
  onCategory: (value: string) => void;
  onBrand: (value: string) => void;
  onPrice: (min: number | null, max: number | null) => void;
  /** On /kategori/[slug]: categories are links to their own pages, not filters. */
  linkCategories: boolean;
};

const optionClassName = (active: boolean) =>
  `flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-sm transition-colors ${
    active ? "bg-brand-tint font-semibold text-brand-fg" : "text-body hover:bg-canvas hover:text-ink-soft"
  }`;

/** Rupiah amount from a URL param; null when absent or not a positive number. */
function readPrice(value: string | null) {
  const price = Number(value);
  return value && Number.isFinite(price) && price > 0 ? Math.round(price) : null;
}

/** "150000" -> "150.000" while typing; digits only are kept. */
function formatDigits(value: string) {
  const digits = value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9);
  return digits ? Number(digits).toLocaleString("id-ID") : "";
}

function parseDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits) : null;
}

/**
 * Two typed price fields instead of a slider. The filter applies on
 * "Terapkan" or Enter, so the grid doesn't jump while the shopper types.
 */
function PriceFilter({
  idPrefix,
  min,
  max,
  range,
  onApply,
}: {
  idPrefix: string;
  min: number | null;
  max: number | null;
  range: { min: number; max: number };
  onApply: (min: number | null, max: number | null) => void;
}) {
  const [minText, setMinText] = useState(min ? formatDigits(String(min)) : "");
  const [maxText, setMaxText] = useState(max ? formatDigits(String(max)) : "");
  const inputClassName =
    "h-11 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-3 text-base tabular-nums text-ink outline-none transition-colors placeholder:text-muted focus-visible:border-sage sm:text-sm";
  const fields = [
    { key: "min", label: "Minimal (Rp)", value: minText, setValue: setMinText, example: range.min },
    { key: "max", label: "Maksimal (Rp)", value: maxText, setValue: setMaxText, example: range.max },
  ];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        let nextMin = parseDigits(minText);
        let nextMax = parseDigits(maxText);
        // Swap a reversed range instead of showing an empty result.
        if (nextMin !== null && nextMax !== null && nextMin > nextMax) [nextMin, nextMax] = [nextMax, nextMin];
        onApply(nextMin, nextMax);
      }}
    >
      <fieldset>
        <legend className="text-base font-bold text-ink">Harga</legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {fields.map(({ key, label, value, setValue, example }) => (
            <div key={key}>
              <label className="text-xs font-medium text-body" htmlFor={`${idPrefix}-price-${key}`}>
                {label}
              </label>
              <div className="mt-1">
                <input
                  autoComplete="off"
                  className={inputClassName}
                  id={`${idPrefix}-price-${key}`}
                  inputMode="numeric"
                  onChange={(event) => setValue(formatDigits(event.target.value))}
                  placeholder={example ? example.toLocaleString("id-ID") : ""}
                  value={value}
                />
              </div>
            </div>
          ))}
        </div>
      </fieldset>
      <div className="mt-3 flex gap-2">
        <button
          className="min-h-11 flex-1 rounded-lg bg-brand text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
          type="submit"
        >
          Terapkan
        </button>
        {(min !== null || max !== null) && (
          <button
            className="min-h-11 rounded-lg px-3 text-sm font-semibold text-sage hover:bg-canvas hover:text-brand-fg"
            onClick={() => onApply(null, null)}
            type="button"
          >
            Reset
          </button>
        )}
      </div>
    </form>
  );
}

const BRANDS_SHOWN = 10;

/**
 * Brand list trimmed to the ten with the most products, plus a search field
 * and a "show all" toggle. The selected brand always stays visible.
 */
function BrandFilter({
  idPrefix,
  brands,
  brand,
  onBrand,
}: {
  idPrefix: string;
  brands: FacetOption[];
  brand: string;
  onBrand: (value: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const query = normalizeQuery(search);

  let shown: FacetOption[];
  if (query) {
    shown = brands.filter((option) => option.label.toLocaleLowerCase("id-ID").includes(query));
  } else if (showAll || brands.length <= BRANDS_SHOWN) {
    shown = brands;
  } else {
    const top = brands
      .toSorted((a, b) => b.count - a.count || a.label.localeCompare(b.label, "id-ID"))
      .slice(0, BRANDS_SHOWN);
    const selected = brands.find((option) => option.value === brand);
    if (selected && !top.includes(selected)) top.push(selected);
    shown = top.toSorted((a, b) => a.label.localeCompare(b.label, "id-ID"));
  }

  const searchId = `${idPrefix}-brand-search`;

  return (
    <section aria-labelledby={`${idPrefix}-brand`}>
      <h3 className="text-base font-bold text-ink" id={`${idPrefix}-brand`}>
        Brand
      </h3>
      {brands.length > BRANDS_SHOWN && (
        <div className="relative mt-3">
          <label className="sr-only" htmlFor={searchId}>
            Cari brand
          </label>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            autoComplete="off"
            className="h-11 w-full rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-base text-ink outline-none transition-colors placeholder:text-muted focus-visible:border-sage sm:text-sm"
            id={searchId}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Cari dari ${brands.length} brand`}
            type="search"
            value={search}
          />
        </div>
      )}
      <ul className="mt-2 space-y-0.5">
        {shown.map(({ value, label, count }) => (
          <li key={value}>
            <button
              aria-pressed={brand === value}
              className={optionClassName(brand === value)}
              onClick={() => onBrand(brand === value ? "" : value)}
              type="button"
            >
              {label}
              <span className="text-xs tabular-nums text-muted">{count}</span>
            </button>
          </li>
        ))}
      </ul>
      {query && shown.length === 0 && (
        <p className="px-2.5 py-2 text-sm text-muted">Tidak ada brand &ldquo;{search.trim()}&rdquo;.</p>
      )}
      {!query && brands.length > BRANDS_SHOWN && (
        <button
          aria-expanded={showAll}
          className="mt-1 min-h-11 px-2.5 text-sm font-semibold text-sage hover:text-brand-fg"
          onClick={() => setShowAll((value) => !value)}
          type="button"
        >
          {showAll ? "Tampilkan lebih sedikit" : `Tampilkan semua (${brands.length})`}
        </button>
      )}
    </section>
  );
}

function FilterPanel({
  idPrefix,
  category,
  brand,
  categories,
  brands,
  totalCount,
  priceRange,
  minPrice,
  maxPrice,
  onlyInStock,
  onOnlyInStock,
  onCategory,
  onBrand,
  onPrice,
  linkCategories,
}: FilterPanelProps) {
  return (
    // Sections are grouped by space, not divider lines.
    <div className="space-y-7">
      <button
        aria-checked={onlyInStock}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl bg-canvas px-3 text-left text-sm font-semibold text-ink-soft transition-colors hover:bg-brand-tint"
        onClick={() => onOnlyInStock(!onlyInStock)}
        role="switch"
        type="button"
      >
        Hanya ada stok
        <span
          aria-hidden="true"
          className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${onlyInStock ? "bg-brand" : "bg-line-strong"}`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow-sm transition-transform ${
              onlyInStock ? "translate-x-[1.125rem]" : "translate-x-0.5"
            }`}
          />
        </span>
      </button>

      <section aria-labelledby={`${idPrefix}-category`}>
        <h3 className="text-base font-bold text-ink" id={`${idPrefix}-category`}>
          Jenis hewan
        </h3>
        {linkCategories ? (
          <ul className="mt-2 space-y-0.5">
            <li>
              <Link className={optionClassName(false)} href="/produk">
                Semua produk
              </Link>
            </li>
            {categories.map(({ value, label, count }) => (
              <li key={value}>
                <Link
                  aria-current={category === value ? "page" : undefined}
                  className={optionClassName(category === value)}
                  href={`/kategori/${encodeURIComponent(value)}`}
                >
                  <span className="flex items-center gap-2">
                    <CategoryIcon category={label} />
                    {label}
                  </span>
                  <span className="text-xs tabular-nums text-muted">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="mt-2 space-y-0.5">
            <li>
              <button aria-pressed={category === ""} className={optionClassName(category === "")} onClick={() => onCategory("")} type="button">
                Semua produk
                <span className="text-xs tabular-nums text-muted">{totalCount}</span>
              </button>
            </li>
            {categories.map(({ value, label, count }) => (
              <li key={value}>
                <button aria-pressed={category === value} className={optionClassName(category === value)} onClick={() => onCategory(value)} type="button">
                  <span className="flex items-center gap-2">
                    <CategoryIcon category={label} />
                    {label}
                  </span>
                  <span className="text-xs tabular-nums text-muted">{count}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {priceRange.max > priceRange.min && (
        // Remount when the URL changes elsewhere (chip removed, "Hapus filter").
        <PriceFilter
          idPrefix={idPrefix}
          key={`${minPrice}-${maxPrice}`}
          max={maxPrice}
          min={minPrice}
          onApply={onPrice}
          range={priceRange}
        />
      )}

      {brands.length > 0 && <BrandFilter brand={brand} brands={brands} idPrefix={idPrefix} onBrand={onBrand} />}
    </div>
  );
}

export default function ProductCatalog({
  products,
  categories,
  brands,
  lockedCategory,
}: {
  /** On a category page, only that category's products. */
  products: ProductCardData[];
  /** Categories with products, in the dashboard's order (`getShopCategories`). */
  categories: FacetOption[];
  /** Brands with products, sorted by name (`getBrands`). */
  brands: FacetOption[];
  /** Slug of the category page this catalog sits on (/kategori/[slug]). */
  lockedCategory?: string;
}) {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const category =
    lockedCategory ?? resolveFacet(searchParams.get("kategori") ?? searchParams.get("category"), categories);
  const brand = resolveFacet(searchParams.get("brand"), brands);
  const sortOrder = readSort(searchParams.get("sort"));
  const minPrice = readPrice(searchParams.get("min"));
  const maxPrice = readPrice(searchParams.get("max"));
  const onlyInStock = searchParams.get("stok") === "ada";

  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();

  // Close the sheet if Next.js hides this page during navigation.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  function updateParams(changes: Record<string, string | null>, mode: "push" | "replace" = "push") {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const search = params.toString();
    const url = search ? `?${search}` : window.location.pathname;
    if (mode === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  }

  const priceRange = useMemo(() => {
    const prices = products.map((product) => product.price);
    return {
      min: prices.length ? Math.min(...prices) : 0,
      max: prices.length ? Math.max(...prices) : 0,
    };
  }, [products]);

  const visibleProducts = useMemo(() => {
    const normalized = normalizeQuery(query);
    const filtered = products.filter(
      (product) =>
        (!category || product.category?.slug === category) &&
        (!brand || product.brand?.slug === brand) &&
        (minPrice === null || product.price >= minPrice) &&
        (maxPrice === null || product.price <= maxPrice) &&
        (!onlyInStock || product.stockStatus === "tersedia") &&
        matchesQuery(product, normalized),
    );
    const sorted =
      sortOrder === "price-asc"
        ? filtered.toSorted((a, b) => a.price - b.price)
        : sortOrder === "price-desc"
          ? filtered.toSorted((a, b) => b.price - a.price)
          : filtered;
    // Whatever the sort, products that can be bought now come first.
    return inStockFirst(sorted);
  }, [brand, category, maxPrice, minPrice, onlyInStock, products, query, sortOrder]);

  // "Load more" paging. The count is stored with the filters it was built for,
  // so any filter change starts again from the first batch.
  const filterKey = [query, category, brand, minPrice, maxPrice, onlyInStock, sortOrder].join("|");
  const [paging, setPaging] = useState({ key: filterKey, count: PRODUCTS_PER_BATCH });
  const shownCount = paging.key === filterKey ? paging.count : PRODUCTS_PER_BATCH;
  const shownProducts = visibleProducts.slice(0, shownCount);
  const remainingCount = Math.max(0, visibleProducts.length - shownCount);


  const activeFilters = [
    query && { key: "q", label: `Pencarian: ${query}` },
    // A category page's own category is not a removable filter.
    category && !lockedCategory && {
      key: "kategori",
      label: categories.find((option) => option.value === category)?.label ?? category,
    },
    brand && { key: "brand", label: brands.find((option) => option.value === brand)?.label ?? brand },
    (minPrice !== null || maxPrice !== null) && {
      key: "harga",
      label:
        minPrice !== null && maxPrice !== null
          ? `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`
          : minPrice !== null
            ? `Mulai ${formatPrice(minPrice)}`
            : `Sampai ${formatPrice(maxPrice ?? 0)}`,
    },
    onlyInStock && { key: "stok", label: "Ada stok" },
  ].filter((item): item is { key: string; label: string } => Boolean(item));

  function clearAll() {
    updateParams({ q: null, kategori: null, category: null, brand: null, min: null, max: null, stok: null });
  }

  const panelProps = {
    category,
    brand,
    categories,
    brands,
    totalCount: products.length,
    priceRange,
    minPrice,
    maxPrice,
    onlyInStock,
    onOnlyInStock: (value: boolean) => updateParams({ stok: value ? "ada" : null }),
    // Writes the new `kategori` param and drops the legacy `category` one.
    onCategory: (value: string) => updateParams({ kategori: value || null, category: null }),
    onBrand: (value: string) => updateParams({ brand: value || null }),
    onPrice: (min: number | null, max: number | null) =>
      updateParams({ min: min === null ? null : String(min), max: max === null ? null : String(max) }),
    linkCategories: lockedCategory !== undefined,
  };

  const filterCount = activeFilters.filter(({ key }) => key !== "q").length;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8">
      <aside aria-label="Filter produk" className="hidden rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-40 lg:block">
        <h2 className="sr-only">Filter produk</h2>
        <FilterPanel idPrefix="side" {...panelProps} />
      </aside>

      <dialog
        aria-labelledby={dialogTitleId}
        className="m-0 mt-auto max-h-[85dvh] w-full max-w-none flex-col rounded-t-3xl bg-surface p-0 text-ink backdrop:bg-scrim/40 open:flex lg:hidden"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        ref={dialogRef}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-lg font-semibold" id={dialogTitleId}>
            Filter produk
          </h2>
          <button
            aria-label="Tutup filter"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft hover:bg-sand"
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <FilterPanel idPrefix="sheet" {...panelProps} />
        </div>
        <div className="flex gap-3 border-t border-line px-5 py-3">
          <button
            className="min-h-12 flex-1 rounded-full border border-line-strong text-sm font-semibold text-brand-fg hover:bg-brand-tint"
            onClick={clearAll}
            type="button"
          >
            Hapus filter
          </button>
          <button
            className="min-h-12 flex-[2] rounded-full bg-brand text-sm font-semibold text-white hover:bg-brand-strong"
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            Lihat {visibleProducts.length} produk
          </button>
        </div>
      </dialog>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <button
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-sm font-semibold text-ink-soft hover:bg-brand-tint lg:hidden"
            onClick={() => dialogRef.current?.showModal()}
            type="button"
          >
            <FilterIcon />
            Filter
            {filterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs text-white">
                {filterCount}
              </span>
            )}
          </button>

          {/* The sidebar already shows totals, so the count only appears
              when filters narrow the list (the empty state covers zero). */}
          {activeFilters.length > 0 && visibleProducts.length > 0 && (
            <p aria-hidden="true" className="text-sm text-body">
              <span className="font-semibold tabular-nums text-ink">{visibleProducts.length}</span> produk ditemukan
            </p>
          )}
          <p aria-live="polite" className="sr-only">
            {visibleProducts.length} produk
          </p>

          <label className="relative ml-auto block">
            <span className="sr-only">Urutkan produk</span>
            <select
              className="h-11 appearance-none rounded-full border border-line-strong bg-surface pl-4 pr-10 text-sm text-ink-soft outline-none transition-colors focus-visible:border-sage"
              onChange={(event) =>
                updateParams({ sort: event.target.value === "featured" ? null : event.target.value })
              }
              value={sortOrder}
            >
              {(Object.keys(SORT_LABELS) as SortOrder[]).map((value) => (
                <option key={value} value={value}>
                  {SORT_LABELS[value]}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          </label>
        </div>

        {activeFilters.length > 0 && (
          <ul aria-label="Filter aktif" className="mt-3 flex flex-wrap gap-2">
            {activeFilters.map(({ key, label }) => (
              <li key={key}>
                <button
                  aria-label={`Hapus filter ${label}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-tint py-1 pl-3 pr-2 text-sm font-medium text-brand-fg hover:bg-brand-soft"
                  onClick={() => {
                    updateParams(
                      key === "kategori"
                        ? { kategori: null, category: null }
                        : key === "harga"
                          ? { min: null, max: null }
                          : { [key]: null },
                    );
                  }}
                  type="button"
                >
                  <span className="max-w-[16rem] truncate">{label}</span>
                  <CloseIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
            {activeFilters.length > 1 && (
              <li>
                <button className="min-h-9 px-2 text-sm font-semibold text-sage hover:text-brand-fg" onClick={clearAll} type="button">
                  Hapus semua
                </button>
              </li>
            )}
          </ul>
        )}

        <div className="mt-4">
          {/* Keeps the heading order h1 > h2 > h3 (card titles are h3). */}
          <h2 className="sr-only">Daftar produk</h2>
          {shownProducts.length > 0 ? (
            <ProductGrid>
              {shownProducts.map((product, index) => (
                // The first row is above the fold on most screens: load it first.
                <ProductCard eager={index < 4} key={product.id} product={product} />
              ))}
            </ProductGrid>
          ) : (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
              <p className="text-base font-semibold text-ink-soft">Tidak ada produk yang cocok</p>
              <p className="mt-2 text-sm text-muted">Coba kata kunci lain atau hapus sebagian filter.</p>
              {activeFilters.length > 0 && (
                <button
                  className="mt-5 inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-sm font-semibold text-brand-fg hover:bg-brand-tint"
                  onClick={clearAll}
                  type="button"
                >
                  Hapus semua filter
                </button>
              )}
            </div>
          )}
        </div>

        {remainingCount > 0 && (
          <div className="mt-8 flex flex-col items-center gap-2">
            <button
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-line-strong bg-surface px-6 text-sm font-semibold text-brand-fg transition-colors hover:bg-brand-tint"
              onClick={() => setPaging({ key: filterKey, count: shownCount + PRODUCTS_PER_BATCH })}
              type="button"
            >
              Muat {Math.min(PRODUCTS_PER_BATCH, remainingCount)} produk lagi
            </button>
            <p className="text-sm text-muted">
              {shownCount} dari {visibleProducts.length} produk ditampilkan
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
