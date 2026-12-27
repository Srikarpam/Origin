
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { products } from "../../data/products";
import logo from "../../assets/images/okart-logo-transparent.png";

const varieties = [...new Set(products.map((product) => product.name))];

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedVariety = searchParams.get("search") ?? "";

  const handleVarietyChange = (value: string) => {
    if (location.pathname !== "/home") {
      navigate(value ? `/home?search=${encodeURIComponent(value)}` : "/home");
      return;
    }

    if (value) {
      setSearchParams({ search: value });
    } else {
      setSearchParams({});
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 bg-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        {/* Circular O-Kart Logo */}
        <button
          type="button"
          className="shrink-0"
          onClick={() => navigate("/home")}
          aria-label="Go to home"
        >
          <img
            src={logo}
            alt="O-Kart"
            className="h-12 w-12 rounded-full object-contain"
          />
        </button>

        {/* Pootharekulu Varieties Dropdown */}
        <div className="flex min-w-0 flex-1 justify-center px-2 sm:px-4">
          <select
            value={selectedVariety}
            onChange={(event) => handleVarietyChange(event.target.value)}
            aria-label="Choose a Pootharekulu variety"
            className="w-full max-w-lg cursor-pointer rounded-full border border-orange-300 bg-white px-4 py-3 text-gray-700 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200 sm:px-5"
          >
            <option value="">All Varieties — Choose a product</option>

            {varieties.map((variety) => (
              <option key={variety} value={variety}>
                {variety}
              </option>
            ))}
          </select>
        </div>

        {/* Right Menu */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-6">
          <button
            type="button"
            onClick={() => navigate("/orders")}
            className="font-medium hover:text-orange-600"
          >
            Orders
          </button>

          <button
            type="button"
            onClick={() => navigate("/cart")}
            className="font-medium hover:text-orange-600"
          >
            🛒 Cart
          </button>

          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="font-medium hover:text-orange-600"
          >
            👤 Profile
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-full bg-orange-500 px-3 py-2 text-white transition hover:bg-orange-600 sm:px-4"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
