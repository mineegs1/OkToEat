export type ProductDataSource = 'openfoodfacts' | 'cache' | 'ocr_manual';

export interface Product {
  barcode: string;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  quantity: string | null;
  ingredientsTextIt: string | null;
  ingredientsTextEn: string | null;
  ingredientsTextFallback: string | null;
  allergensTags: string[];
  tracesTags: string[];
  ingredientsTags: string[];
  categoriesTags: string[];
  hasIngredientsData: boolean;
  fetchedAt: string;
  source: ProductDataSource;
}

export type ProductLookupResult =
  | {
      status: 'found';
      product: Product;
      offlineFallback: boolean;
    }
  | {
      status: 'not_found';
      barcode: string;
    }
  | {
      status: 'network_error';
      barcode: string;
      message: string;
    }
  | {
      status: 'invalid_barcode';
      barcode: string;
    };

export interface AlternativesSearchResult {
  status: 'ready' | 'no_category' | 'network_error';
  alternatives: Product[];
  searchedCategory: string | null;
  errorDetail?: string | null;
}
