
import {  useEffect,useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Mail } from "lucide-react";
import Navbar from "../component/HomePage/Navbar";

import { useCart } from "../context/CartContext";
import { products as localProducts } from "../data/products";

import heroImage from "../assets/products/hero1.jpg";

import srinidhiShop from "../assets/images/srinidhi-shop.jpg";
import makingProcess from "../assets/images/making-process.jpg";
import dryFruitPootharekulu from "../assets/images/dry-fruit-pootharekulu.jpg";
import productSingle from "../assets/images/product-single.jpg";
import productCloseup from "../assets/images/product-closeup.jpg";
import bellamDryFruits from "../assets/images/bellam-dry-fruits.jpg";
import atreyapuramOrigin from "../assets/images/atreyapuram-origin.jpg";
import okartLogo from "../assets/images/okart-logo-transparent.png";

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
  description: string;
  image: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  origin: string;
  category: string;
}

const HomePage = () => {
  const navigate = useNavigate();
  const { addToCart,increaseQuantity,
  decreaseQuantity, cart } = useCart();

  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("search") ?? "";

const [apiProducts, setApiProducts] = useState<DisplayProduct[]>([]);
const [loadingProducts, setLoadingProducts] = useState(true);
const [productsError, setProductsError] = useState("");

useEffect(() => {
  const fetchProducts = async () => {
    try {
      setProductsError("");

      const response = await fetch(
        "https://okart-backend-li2v.onrender.com/api/products"
      );

      if (!response.ok) {
        throw new Error("Failed to fetch products.");
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error("Unable to load products.");
      }

      const mappedProducts: DisplayProduct[] = data.products
        .filter((product: ApiProduct) => product.isAvailable)
        .map((product: ApiProduct) => {
          const localProduct = localProducts.find(
            (item) => String(item.id) === product.productId
          );

          return {
            id: product.productId,
            name: product.name,
            description: product.description,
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

      setApiProducts(mappedProducts);

      console.log(
        "Homepage products from API:",
        mappedProducts
      );
    } catch (error) {
      console.error("Homepage product error:", error);
      setProductsError("Unable to load products. Please check your backend.");
    } finally {
      setLoadingProducts(false);
    }
  };

  fetchProducts();
}, []);

  

  // Filter products using the selected variety from the navbar.
  
const filteredVarieties = useMemo(() => {
  const search = query.trim().toLowerCase();

  if (!search) {
    return apiProducts;
  }

  return apiProducts.filter((product) =>
    product.name.toLowerCase().includes(search)
  );
}, [query, apiProducts]);

useEffect(() => {
  if (!query.trim()) return;

  const timer = window.setTimeout(() => {
    document.getElementById("varieties")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, 100);

  return () => window.clearTimeout(timer);
}, [query]);
  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

 
const handleAddToCart = (product: DisplayProduct) => {
  addToCart({
    id: String(product.id),
    name: product.name,
    image: product.image,
    price: product.price,
    quantity: 1,
  });
};


const cartCount = cart.reduce(
  (total, item) => total + item.quantity,
  0
);
  return (
    <div className="min-h-screen bg-stone-50 text-slate-800">
      <Navbar />

      {/* Hero Banner */}
      <section className="mx-auto mt-4 max-w-[1600px] px-4 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-3xl bg-[#082D50]">
          <img
            src={heroImage}
            alt="O-Kart Atreyapuram Pootharekulu assorted gift box"
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />

          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#082D50]/65 via-[#082D50]/30 to-[#082D50]/5" />

          <div className="flex min-h-[410px] items-center px-6 py-12 sm:min-h-[450px] sm:px-12 lg:px-16">
            <div className="max-w-2xl text-white">
              <span className="inline-block rounded-full border border-orange-300/70 bg-orange-500/15 px-4 py-2 text-sm font-semibold text-orange-200">
                A Taste of Andhra Tradition
              </span>

              <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
                Authentic
                <span className="block">Atreyapuram</span>
                <span className="block text-orange-400">
                  Pootharekulu
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-7 text-white/90 sm:text-lg">
                Discover the delicate, paper-thin traditional sweet
                from Atreyapuram. Explore classic favourites,
                delicious dry-fruit varieties and premium assorted
                gift boxes from O-Kart.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection("varieties")}
                  className="rounded-xl bg-orange-500 px-6 py-3 font-bold text-white shadow-md transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:ring-offset-2 focus:ring-offset-[#082D50]"
                >
                  Shop Now <span className="ml-2">→</span>
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection("our-story")}
                  className="rounded-xl border border-white/70 px-6 py-3 font-bold text-white transition hover:bg-white hover:text-[#082D50]"
                >
                  Learn More
                </button>
              </div>

              <p className="mt-4 text-sm text-white/80">
                Traditional favourites · Nut-filled treats · Gift boxes
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Explore Varieties */}
      <section
        id="varieties"
        className="mx-auto max-w-[1600px] scroll-mt-24 px-4 py-10 sm:px-6 sm:py-12"
      >
        <div className="mb-7 text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-orange-600 sm:text-sm">
            Made for Sweet Moments
          </span>

          <h2 className="mt-2 text-3xl font-extrabold text-[#082D50] sm:text-4xl">
            Explore Our Varieties
          </h2>

          <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Discover traditional, nut-filled and speciality
            Pootharekulu from Atreyapuram.
          </p>
        </div>

        <p className="mb-4 text-sm text-slate-500">
          Showing {filteredVarieties.length} of {apiProducts.length} varieties
        </p>

        {loadingProducts ? (
  <div className="py-10 text-center text-slate-500">
    Loading O-Kart products...
  </div>
) : productsError ? (
  <div className="py-10 text-center text-red-600">
    {productsError}
  </div>
) : filteredVarieties.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredVarieties.map((product) => (
              <article
                key={product.id}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg"
              >
                {/* Product Image */}
                <button
                  type="button"
                  onClick={() => navigate(`/product/${product.id}`)}
                  className="block w-full overflow-hidden bg-orange-50 text-left"
                  aria-label={`View ${product.name}`}
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    className="h-40 w-full object-cover transition duration-300 group-hover:scale-105 sm:h-44"
                  />
                </button>

                {/* Product Details */}
                <div className="flex flex-1 flex-col p-4">
                  <span className="mb-2 w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#075985]">
                    {product.category}
                  </span>

                  <button
                    type="button"
                    onClick={() => navigate(`/product/${product.id}`)}
                    className="text-left text-base font-bold leading-snug text-[#082D50] transition hover:text-orange-600"
                  >
                    {product.name}
                  </button>

                  <p className="mt-2 line-clamp-2 flex-1 text-sm leading-5 text-slate-600">
                    {product.description}
                  </p>

                  
<div className="mt-4 flex items-center justify-between gap-2">
  <div className="flex flex-col">
    <span className="text-lg font-extrabold text-[#082D50]">
      ₹{product.price}
    </span>

    {product.discountPercent > 0 &&
      product.originalPrice > product.price && (
        <div className="mt-1 flex items-center gap-2">
          <span className="text-sm text-gray-400 line-through">
            ₹{product.originalPrice}
          </span>

          <span className="text-xs font-bold text-green-600">
            {product.discountPercent}% OFF
          </span>
        </div>
      )}
  </div>


                   

{/* ADD TO CART / QUANTITY CONTROLS */}
{(() => {
  const cartItem = cart.find(
    (item) => item.id === String(product.id)
  );

  const quantity = cartItem?.quantity ?? 0;

  if (quantity === 0) {
    return (
      <button
        type="button"
        onClick={() => handleAddToCart(product)}
        className="rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600"
      >
        + Add to Cart
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-orange-400 bg-orange-50 p-1.5">

      {/* DECREASE QUANTITY */}
      <button
        type="button"
        onClick={() => decreaseQuantity(String(product.id))}
        className="flex h-9 w-9 items-center justify-center rounded-md bg-white text-lg font-bold text-orange-600 hover:bg-orange-100"
        aria-label={`Decrease ${product.name} quantity`}
      >
        −
      </button>

      {/* CURRENT QUANTITY */}
      <span className="min-w-5 text-center font-bold text-[#0B3154]">
        {quantity}
      </span>

      {/* INCREASE QUANTITY */}
      <button
        type="button"
        onClick={() => increaseQuantity(String(product.id))}
        className="flex h-9 w-9 items-center justify-center rounded-md bg-orange-500 text-lg font-bold text-white hover:bg-orange-600"
        aria-label={`Increase ${product.name} quantity`}
      >
        +
      </button>

    </div>
  );
})()}


                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-blue-200 bg-blue-50 px-6 py-10 text-center">
            <h3 className="text-lg font-bold text-[#082D50]">
              No varieties found
            </h3>

            <p className="mt-2 text-sm text-slate-600">
              No products match this variety. Please choose another option.
            </p>

            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="mt-4 rounded-lg bg-[#082D50] px-4 py-2 font-semibold text-white transition hover:bg-[#10456F]"
            >
              Show All Varieties
            </button>
          </div>
        )}

        {/* Cart Summary */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50 p-4 sm:p-5">
          <div>
            <h3 className="font-bold text-[#082D50]">
              Your sweet selection
            </h3>

            <p className="mt-1 text-sm text-slate-600">
              {cartCount === 0
                ? "Choose your favourite Pootharekulu varieties."
                : `${cartCount} item${cartCount === 1 ? "" : "s"} in your cart.`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/cart")}
            className="rounded-lg bg-[#082D50] px-5 py-2.5 font-semibold text-white transition hover:bg-[#10456F]"
          >
            View Cart →
          </button>
        </div>
      </section>

     




  

{/* SRI NIDHI - OUR STORY JOURNEY */}

<section
  id="our-story"
  className="scroll-mt-24 overflow-hidden bg-[#FFFAF3] py-12 sm:py-16 lg:py-20"
>
  <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">

    {/* STORY HEADING */}
    <div className="mx-auto mb-10 max-w-3xl text-center sm:mb-14">

      <span className="inline-flex rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-extrabold tracking-[0.16em] text-[#F47721] sm:text-sm">
        THE STORY BEHIND THE SWEET
      </span>

      <h2 className="mt-5 text-3xl font-extrabold leading-tight text-[#0B3154] sm:text-4xl lg:text-5xl">
        A Journey of
        <span className="block text-[#F47721]">
          Tradition & Taste
        </span>
      </h2>

      <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-stone-600 sm:text-base sm:leading-8">
        From the traditional streets of Atreyapuram to the
        delightful flavours of Sri Nidhi Putharekulu,
        discover the journey behind this beloved Andhra sweet.
      </p>

    </div>

    {/* UNIFIED JOURNEY TIMELINE */}
    <div className="relative mx-auto max-w-5xl">

      {/* Continuous timeline */}
      <div className="absolute bottom-12 left-[15px] top-8 w-px border-l-2 border-dashed border-orange-300 sm:left-[23px]" />

      <div className="space-y-5 sm:space-y-7 lg:space-y-8">

        {/* MILESTONE 01 - ORIGIN */}
        <article className="relative pl-9 sm:pl-14">

          {/* Timeline node */}
          <div className="absolute left-0 top-7 z-10 flex h-8 w-8 items-center justify-center rounded-full border-[5px] border-[#FFFAF3] bg-[#F47721] shadow-md sm:top-8 sm:h-12 sm:w-12">
            <span className="text-[9px] font-extrabold text-white sm:text-xs">
              01
            </span>
          </div>

          <div className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-2xl border border-orange-100 bg-white p-2.5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-6 sm:p-4 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">

            <div className="h-full min-h-[120px] overflow-hidden rounded-xl sm:min-h-[170px] lg:min-h-[190px]">
              <img
                src={atreyapuramOrigin}
                alt="Atreyapuram, the origin of traditional Pootharekulu"
                className="h-full w-full object-cover transition duration-500 hover:scale-105"
                loading="lazy"
              />
            </div>

            <div className="py-2 pr-1 sm:py-3 sm:pr-4">

              <span className="text-[10px] font-extrabold tracking-[0.14em] text-[#F47721] sm:text-xs">
                MILESTONE 01
              </span>

              <h3 className="mt-1.5 text-lg font-extrabold leading-tight text-[#0B3154] sm:text-2xl lg:text-3xl">
                The Origin
              </h3>

              <p className="mt-2 text-xs leading-5 text-stone-600 sm:mt-3 sm:text-sm sm:leading-7">
                Our journey begins in Atreyapuram, in the
                Godavari region of Andhra Pradesh, a place
                renowned for its delicate traditional
                Pootharekulu.
              </p>

              <p className="mt-2 text-[10px] font-bold text-[#F47721] sm:mt-3 sm:text-sm">
                Atreyapuram • East Godavari
              </p>

            </div>
          </div>
        </article>

        {/* MILESTONE 02 - MAKING */}
        <article className="relative pl-9 sm:pl-14">

          <div className="absolute left-0 top-7 z-10 flex h-8 w-8 items-center justify-center rounded-full border-[5px] border-[#FFFAF3] bg-[#F47721] shadow-md sm:top-8 sm:h-12 sm:w-12">
            <span className="text-[9px] font-extrabold text-white sm:text-xs">
              02
            </span>
          </div>

          <div className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-2xl border border-orange-100 bg-white p-2.5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-6 sm:p-4 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">

            <div className="h-full min-h-[120px] overflow-hidden rounded-xl sm:min-h-[170px] lg:min-h-[190px]">
              <img
                src={makingProcess}
                alt="Traditional Pootharekulu preparation process"
                className="h-full w-full object-cover transition duration-500 hover:scale-105"
                loading="lazy"
              />
            </div>

            <div className="py-2 pr-1 sm:py-3 sm:pr-4">

              <span className="text-[10px] font-extrabold tracking-[0.14em] text-[#F47721] sm:text-xs">
                MILESTONE 02
              </span>

              <h3 className="mt-1.5 text-lg font-extrabold leading-tight text-[#0B3154] sm:text-2xl lg:text-3xl">
                The Art of Making
              </h3>

              <p className="mt-2 text-xs leading-5 text-stone-600 sm:mt-3 sm:text-sm sm:leading-7">
                Pootharekulu begins with delicate rice sheets.
                The traditional preparation requires skill and
                patience to handle these incredibly thin layers.
              </p>

              <p className="mt-2 text-xs leading-5 text-stone-600 sm:mt-2 sm:text-sm sm:leading-7">
                Each layer is carefully prepared as part of
                the craft that makes this sweet distinctive.
              </p>

            </div>
          </div>
        </article>

        {/* MILESTONE 03 - FILLINGS */}
        <article className="relative pl-9 sm:pl-14">

          <div className="absolute left-0 top-7 z-10 flex h-8 w-8 items-center justify-center rounded-full border-[5px] border-[#FFFAF3] bg-[#F47721] shadow-md sm:top-8 sm:h-12 sm:w-12">
            <span className="text-[9px] font-extrabold text-white sm:text-xs">
              03
            </span>
          </div>

          <div className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-2xl border border-orange-100 bg-white p-2.5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-6 sm:p-4 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">

            <div className="h-full min-h-[120px] overflow-hidden rounded-xl sm:min-h-[170px] lg:min-h-[190px]">
              <img
                src={dryFruitPootharekulu}
                alt="Dry fruit Pootharekulu in a box"
                className="h-full w-full object-cover transition duration-500 hover:scale-105"
                loading="lazy"
              />
            </div>

            <div className="py-2 pr-1 sm:py-3 sm:pr-4">

              <span className="text-[10px] font-extrabold tracking-[0.14em] text-[#F47721] sm:text-xs">
                MILESTONE 03
              </span>

              <h3 className="mt-1.5 text-lg font-extrabold leading-tight text-[#0B3154] sm:text-2xl lg:text-3xl">
                A Delightful Filling
              </h3>

              <p className="mt-2 text-xs leading-5 text-stone-600 sm:mt-3 sm:text-sm sm:leading-7">
                From traditional sweet varieties to rich
                dry-fruit combinations, different fillings
                create delightful flavours and textures.
              </p>

              <p className="mt-2 text-[10px] font-bold text-[#F47721] sm:mt-3 sm:text-sm">
                Sweetness • Ghee • Dry Fruits
              </p>

            </div>
          </div>
        </article>

        {/* MILESTONE 04 - SRI NIDHI */}
        <article className="relative pl-9 sm:pl-14">

          <div className="absolute left-0 top-7 z-10 flex h-8 w-8 items-center justify-center rounded-full border-[5px] border-[#FFFAF3] bg-[#F47721] shadow-md sm:top-8 sm:h-12 sm:w-12">
            <span className="text-[9px] font-extrabold text-white sm:text-xs">
              04
            </span>
          </div>

          <div className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-2xl border border-orange-100 bg-white p-2.5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-6 sm:p-4 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">

            <div className="h-full min-h-[120px] overflow-hidden rounded-xl sm:min-h-[170px] lg:min-h-[190px]">
              <img
                src={srinidhiShop}
                alt="Sri Nidhi Putharekulu shop in Atreyapuram"
                className="h-full w-full object-cover transition duration-500 hover:scale-105"
                loading="lazy"
              />
            </div>

            <div className="py-2 pr-1 sm:py-3 sm:pr-4">

              <span className="text-[10px] font-extrabold tracking-[0.14em] text-[#F47721] sm:text-xs">
                MILESTONE 04
              </span>

              <h3 className="mt-1.5 text-lg font-extrabold leading-tight text-[#0B3154] sm:text-2xl lg:text-3xl">
                Sri Nidhi Putharekulu
              </h3>

              <p className="mt-2 text-xs leading-5 text-stone-600 sm:mt-3 sm:text-sm sm:leading-7">
                Here is the Sri Nidhi Putharekulu shop in
                Atreyapuram, captured in your photograph.
                Its signboard and storefront give this
                journey a real place and identity.
              </p>

              <p className="mt-2 text-[10px] font-bold text-[#F47721] sm:mt-3 sm:text-sm">
                Sri Nidhi • Atreyapuram
              </p>

            </div>
          </div>
        </article>

        {/* MILESTONE 05 - O-KART DESTINATION */}
        <article className="relative pl-9 sm:pl-14">

          <div className="absolute left-0 top-8 z-10 flex h-8 w-8 items-center justify-center rounded-full border-[5px] border-[#FFFAF3] bg-[#F47721] shadow-md sm:top-10 sm:h-12 sm:w-12">
            <span className="text-[9px] font-extrabold text-white sm:text-xs">
              05
            </span>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-[#0B3154] px-5 py-7 shadow-xl sm:rounded-3xl sm:px-10 sm:py-10 lg:px-14 lg:py-12">

            {/* Decorative background elements */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full border border-orange-300/20" />

            <div className="relative z-10">

              <span className="inline-flex rounded-full border border-orange-300/30 bg-orange-400/10 px-3 py-1.5 text-[10px] font-extrabold tracking-[0.16em] text-orange-300 sm:text-xs">
                THE JOURNEY CONTINUES
              </span>

              <h3 className="mt-4 text-2xl font-extrabold leading-tight text-white sm:text-3xl lg:text-4xl">
                From Their Origin,
                <span className="block text-orange-300">
                  To Your Doorstep.
                </span>
              </h3>

              <p className="mt-4 max-w-2xl text-xs leading-6 text-blue-100 sm:text-sm sm:leading-7">
                O-Kart brings you a collection inspired by the
                flavours of Atreyapuram. Explore traditional
                Pootharekulu and discover your favourite variety.
              </p>

              <button
                type="button"
                onClick={() => scrollToSection("varieties")}
                className="mt-6 inline-flex items-center rounded-full bg-[#F47721] px-6 py-3 text-sm font-bold text-white shadow-md transition duration-300 hover:-translate-y-1 hover:bg-orange-600 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-orange-300 focus:ring-offset-2 focus:ring-offset-[#0B3154]"
              >
                Explore Pootharekulu
                <span className="ml-2">→</span>
              </button>

            </div>
          </div>
        </article>

      </div>
    </div>

    {/* PRODUCT PHOTO GALLERY */}
    <div className="mx-auto mt-12 max-w-5xl sm:mt-16 lg:mt-20">

      <div className="mb-6 text-center sm:mb-8">

        <span className="text-xs font-extrabold tracking-[0.18em] text-[#F47721] sm:text-sm">
          A GLIMPSE OF THE FLAVOURS
        </span>

        <h3 className="mt-2 text-2xl font-extrabold text-[#0B3154] sm:text-3xl">
          Made to Delight
        </h3>

        <p className="mx-auto mt-2 max-w-xl text-xs leading-6 text-stone-600 sm:text-sm">
          A closer look at the delicate textures and delightful
          varieties of traditional Pootharekulu.
        </p>

      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">

        <div className="group overflow-hidden rounded-xl shadow-sm sm:rounded-2xl">
          <img
            src={productSingle}
            alt="Traditional Pootharekulu product"
            className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </div>

        <div className="group overflow-hidden rounded-xl shadow-sm sm:rounded-2xl">
          <img
            src={productCloseup}
            alt="Close-up of Pootharekulu"
            className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </div>

        <div className="group overflow-hidden rounded-xl shadow-sm sm:rounded-2xl">
          <img
            src={bellamDryFruits}
            alt="Bellam dry fruits Pootharekulu"
            className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </div>

      </div>
    </div>

  </div>
</section>

{/* PREMIUM O-KART FOOTER */}
<footer className="relative overflow-hidden bg-[#082D50] text-white">

  {/* Top accent */}
  <div className="h-1.5 bg-gradient-to-r from-[#F47721] via-[#FFB36B] to-[#F47721]" />

  {/* Background decoration */}
  <div className="pointer-events-none absolute -right-32 top-24 h-80 w-80 rounded-full bg-orange-400/[0.07] blur-3xl" />
  <div className="pointer-events-none absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-blue-400/[0.07] blur-3xl" />

  {/* Top promotional section */}
  <div className="relative border-b border-white/10 bg-[#0B3154]">
    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-10 text-center sm:px-8 md:flex-row md:text-left">

      <div>
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-orange-300">
          ✨ A Taste of Tradition
        </span>

        <h3 className="mt-3 text-2xl font-extrabold leading-tight text-white sm:text-3xl">
          Discover the Flavours of
          <span className="text-[#F47721]"> Atreyapuram.</span>
        </h3>

        <p className="mt-2 text-sm leading-6 text-blue-100">
          Traditional Pootharekulu, bringing sweetness to every occasion.
        </p>
      </div>

      <button
        type="button"
        onClick={() => scrollToSection("varieties")}
        className="group shrink-0 rounded-full bg-[#F47721] px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-950/20 transition duration-300 hover:-translate-y-1 hover:bg-orange-600 hover:shadow-xl"
      >
        Explore Our Products
        <span className="ml-2 inline-block transition-transform group-hover:translate-x-1">
          →
        </span>
      </button>

    </div>
  </div>

  {/* Main footer */}
  <div className="relative mx-auto max-w-7xl px-6 py-14 sm:px-8 lg:py-16">

    <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">

      {/* BRAND */}
      <div className="sm:col-span-2 lg:col-span-1">

        <div className="inline-flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-lg shadow-orange-950/20">
  <img
    src={okartLogo}
    alt="O-Kart Logo"
    className="h-full w-full object-contain"
  />
</div>

          <div>
            <h3 className="text-3xl font-black tracking-tight text-white">
              O-Kart<span className="text-[#F47721]">.</span>
            </h3>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300">
              Origin Kart
            </p>
          </div>
        </div>

        <p className="mt-5 max-w-xs text-sm leading-7 text-blue-100">
          Bringing the authentic traditional flavours of Atreyapuram
          closer to your home, one sweet moment at a time.
        </p>

        <div className="mt-6 rounded-xl border border-orange-300/20 bg-white/[0.05] p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-orange-300">
            📍 Our Origin
          </p>

          <p className="mt-2 text-sm font-semibold text-white">
            Atreyapuram
          </p>

          <p className="mt-1 text-xs text-blue-200">
            East Godavari, Andhra Pradesh, India
          </p>
        </div>

      </div>

      {/* EXPLORE */}
      <div>
        <h4 className="mb-6 flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.15em] text-white">
          <span className="text-lg">🧭</span>
          Explore
        </h4>

        <div className="flex flex-col items-start gap-4">

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="group flex items-center gap-3 text-sm text-blue-100 transition hover:translate-x-1 hover:text-orange-300"
          >
            <span>🏠</span>
            <span>Home</span>
            <span className="ml-1 opacity-0 transition group-hover:opacity-100">→</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection("varieties")}
            className="group flex items-center gap-3 text-sm text-blue-100 transition hover:translate-x-1 hover:text-orange-300"
          >
            <span>🛍️</span>
            <span>Our Products</span>
            <span className="ml-1 opacity-0 transition group-hover:opacity-100">→</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection("our-story")}
            className="group flex items-center gap-3 text-sm text-blue-100 transition hover:translate-x-1 hover:text-orange-300"
          >
            <span>📖</span>
            <span>Our Story</span>
            <span className="ml-1 opacity-0 transition group-hover:opacity-100">→</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/cart")}
            className="group flex items-center gap-3 text-sm text-blue-100 transition hover:translate-x-1 hover:text-orange-300"
          >
            <span>🛒</span>
            <span>Shopping Cart</span>
            <span className="ml-1 opacity-0 transition group-hover:opacity-100">→</span>
          </button>

        </div>
      </div>

      {/* MY ACCOUNT */}
      <div>
        <h4 className="mb-6 flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.15em] text-white">
          <span className="text-lg">👤</span>
          My Account
        </h4>

        <div className="flex flex-col items-start gap-4">

          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="group flex items-center gap-3 text-sm text-blue-100 transition hover:translate-x-1 hover:text-orange-300"
          >
            <span>👤</span>
            <span>My Profile</span>
            <span className="ml-1 opacity-0 transition group-hover:opacity-100">→</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/orders")}
            className="group flex items-center gap-3 text-sm text-blue-100 transition hover:translate-x-1 hover:text-orange-300"
          >
            <span>📦</span>
            <span>My Orders</span>
            <span className="ml-1 opacity-0 transition group-hover:opacity-100">→</span>
          </button>

        </div>
      </div>

      {/* CUSTOMER CARE */}
      <div>
        <h4 className="mb-6 flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.15em] text-white">
          <span className="text-lg">💬</span>
          Customer Care
        </h4>

        <div className="flex flex-col items-start gap-4">

          <button
            type="button"
            onClick={() => navigate("/my-support-requests")}
            className="group flex items-center gap-3 text-sm text-blue-100 transition hover:translate-x-1 hover:text-orange-300"
          >
            <span>🎧</span>
            <span>Support Requests</span>
            <span className="ml-1 opacity-0 transition group-hover:opacity-100">→</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/my-callback-appointments")}
            className="group flex items-center gap-3 text-sm text-blue-100 transition hover:translate-x-1 hover:text-orange-300"
          >
            <span>📞</span>
            <span>Callback Appointments</span>
            <span className="ml-1 opacity-0 transition group-hover:opacity-100">→</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/my-reported-issues")}
            className="group flex items-center gap-3 text-sm text-blue-100 transition hover:translate-x-1 hover:text-orange-300"
          >
            <span>🚩</span>
            <span>Report an Issue</span>
            <span className="ml-1 opacity-0 transition group-hover:opacity-100">→</span>
          </button>

        </div>


{/* OFFICIAL CUSTOMER SUPPORT EMAIL */}
<a
  href="mailto:okartorigin@gmail.com?subject=O-Kart%20Customer%20Support"
  className="group mt-4 flex w-full items-center gap-3 rounded-xl border border-orange-300/20 bg-white/[0.05] p-3 transition hover:border-orange-300/50 hover:bg-white/[0.10]"
>
  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F47721]/15">
    <Mail size={19} className="text-orange-300" />
  </div>

  <div className="min-w-0">
    <p className="text-xs font-semibold text-orange-300">
      Email Support
    </p>

    <p className="mt-1 break-all text-sm text-blue-100 transition group-hover:text-white">
      okartorigin@gmail.com
    </p>
  </div>
</a>



        {/* Customer care highlight */}
        <div className="mt-7 rounded-xl border border-white/10 bg-white/[0.05] p-4">
          <p className="text-xs font-bold text-orange-300">
            💛 We're here to help
          </p>

          <p className="mt-2 text-xs leading-5 text-blue-200">
            Have a concern about your order? Reach out through our customer
            care options.
          </p>
        </div>

      </div>

    </div>

    {/* BRAND MESSAGE */}
    <div className="mt-14 rounded-2xl border border-white/10 bg-gradient-to-r from-white/[0.04] via-white/[0.08] to-white/[0.04] px-5 py-7 text-center sm:px-8">

      <p className="text-base font-semibold text-white sm:text-lg">
        Every sweet carries a story. Every story has an origin.
      </p>

      <p className="mt-3 text-xs font-bold tracking-[0.2em] text-orange-300">
        FROM THEIR ORIGIN, TO YOUR DOORSTEP.
      </p>

    </div>

    {/* FOOTER BOTTOM */}
    <div className="mt-9 border-t border-white/10 pt-7">
      <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">

        <p className="text-xs leading-6 text-blue-200 sm:text-sm">
          © {new Date().getFullYear()} O-Kart. All rights reserved.
        </p>

        <p className="text-xs text-blue-300">
          Made with ❤️ for traditional Andhra flavours.
        </p>

      </div>
    </div>

  </div>
</footer>
</div>
  );
};
 
export default HomePage;