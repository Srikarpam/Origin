
import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { products as localProducts } from "../../data/products";
import ProductCard from "../HomePage/ProductCard";

interface ApiProduct {
  productId: string;
  name: string;
  description: string;
  price: number;
  originalPrice: number;
  sellingPrice: number;
  discountPercent: number;
  origin: string;
  category: string;
  offerActive: boolean;
  isAvailable: boolean;
}

interface DisplayProduct {
  id: string;
  name: string;
  image: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  origin: string;
  category: string;
}

const ProductsPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [apiProducts, setApiProducts] = useState<DisplayProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const selectedCategory = searchParams.get("category");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          "https://okart-backend-li2v.onrender.com/api/products"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products from server.");
        }

        const data = await response.json();

        if (!data.success) {
          throw new Error("Unable to load products.");
        }

        const mappedProducts: DisplayProduct[] = data.products
          .filter((product: ApiProduct) => product.isAvailable)
          .map((product: ApiProduct) => {
            const localProduct = localProducts.find(
              (item) => item.id === product.productId
            );

            return {
              id: product.productId,
              name: product.name,
              image: localProduct?.image || "",
              price: product.sellingPrice,
              originalPrice: product.originalPrice,
              discountPercent: product.discountPercent,
              origin: product.origin,
              category: product.category,
            };
          })
          .sort(
  (a: DisplayProduct, b: DisplayProduct) =>
    Number(a.id) - Number(b.id)
);
console.log("O-Kart API product data:", mappedProducts);

console.log(
  "Traditional Plain Pootharekulu:",
  mappedProducts.find((product) => product.id === "1")
);
        setApiProducts(mappedProducts);
      } catch (err) {
        console.error("Product loading error:", err);
        setError(
          "Unable to load products. Please check whether your backend is running."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const filteredProducts = selectedCategory
    ? apiProducts.filter(
        (product) =>
          product.category.toLowerCase() ===
          selectedCategory.toLowerCase()
      )
    : apiProducts;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800">

      {/* Header */}
      <div className="max-w-7xl mx-auto px-6 pt-10">

        <button
          onClick={() => navigate(-1)}
          className="mb-6 flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium"
        >
          <span className="text-2xl">←</span>
          Back
        </button>

        <h1 className="text-4xl font-bold">
          {selectedCategory || "All Products"}
        </h1>

        <p className="text-gray-500 mt-2">
          {selectedCategory
            ? `Explore authentic ${selectedCategory.toLowerCase()} from across India.`
            : "Discover authentic sweets, snacks and regional foods from India."}
        </p>

      </div>

      {/* Products */}
      <div className="max-w-7xl mx-auto px-6 py-10">

        {loading ? (
          <div className="text-center py-20">
            <p className="text-lg text-gray-500">
              Loading O-Kart products...
            </p>
          </div>
        ) : error ? (
          <div className="text-center py-20">
            <h2 className="text-2xl font-semibold text-red-600">
              Something went wrong
            </h2>
            <p className="text-gray-500 mt-2">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 bg-orange-500 text-white px-6 py-3 rounded-full"
            >
              Try Again
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20">
            <h2 className="text-2xl font-semibold">
              No products found
            </h2>
            <p className="text-gray-500 mt-2">
              There are no products in this category yet.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">

            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                name={product.name}
                image={product.image}
                price={product.price}
                originalPrice={product.originalPrice}
                discountPercent={product.discountPercent}
                origin={product.origin}
                category={product.category}
              />
            ))}

          </div>
        )}

      </div>

    </div>
  );
};

export default ProductsPage;
