
import { useState } from "react";
import { useCart } from "../../context/CartContext";
import { useNavigate } from "react-router-dom";
import { products } from "../../data/products";

const CartPage = () => {
  const {
    cart,
    addToCart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const navigate = useNavigate();

  const [showClearConfirmation, setShowClearConfirmation] =
    useState(false);

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const delivery = subtotal > 0 ? 50 : 0;
  const total = subtotal + delivery;

  const cartCount = cart.reduce(
    (count, item) => count + item.quantity,
    0
  );

  const recommendedProducts = products
    .filter(
      (product) =>
        !cart.some((item) => item.id === String(product.id))
    )
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-[#FAFAF9] px-4 py-8 text-[#1C1917] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
        <button
          onClick={() => navigate("/home")}
          className="mb-5 flex items-center gap-2 font-medium text-slate-500 transition hover:text-[#F47721]"
        >
          <span className="text-xl">←</span>
          Continue Shopping
        </button>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-[#F47721]">
              Your O-Kart Selection
            </p>

            <h1 className="text-3xl font-extrabold text-[#0B3154] sm:text-4xl lg:text-5xl">
              Your Shopping Cart
            </h1>

            <p className="mt-2 text-sm text-[#78716C] sm:text-base">
              Your favourite Andhra sweets, ready to reach your doorstep.
            </p>
          </div>

          {cart.length > 0 && (
            <div className="rounded-xl border border-orange-100 bg-orange-50 px-5 py-3">
              <p className="text-sm text-slate-600">Items in cart</p>
              <p className="text-2xl font-extrabold text-[#0B3154]">
                {cartCount}
              </p>
            </div>
          )}
        </div>

        {/* EMPTY CART */}
        {cart.length === 0 ? (
          <div className="mx-auto mt-12 max-w-xl rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-orange-50 text-5xl">
              🛍️
            </div>

            <h2 className="text-2xl font-extrabold text-[#0B3154]">
              Your Cart is Empty
            </h2>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#78716C]">
              Looks like you haven't added any delicious Pootharekulu yet.
              Explore our traditional varieties and find your favourite!
            </p>

            <button
              onClick={() => navigate("/home")}
              className="mt-7 rounded-xl bg-[#F47721] px-7 py-3 font-bold text-white shadow-sm transition hover:bg-orange-600"
            >
              Explore Pootharekulu →
            </button>
          </div>
        ) : (
          <>
            {/* CART AND ORDER SUMMARY */}
            <div className="grid items-start gap-7 lg:grid-cols-3">

              {/* CART PRODUCTS */}
              <div className="space-y-5 lg:col-span-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#0B3154]">
                    Cart Items ({cart.length})
                  </h2>

                  <button
                    onClick={() => setShowClearConfirmation(true)}
                    className="text-sm font-semibold text-red-500 transition hover:text-red-700"
                  >
                    Clear Cart
                  </button>
                </div>

                {cart.map((item) => (
                  <article
                    key={item.id}
                    className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:border-orange-200 hover:shadow-md sm:p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-32 w-full rounded-xl bg-orange-50 object-cover sm:h-32 sm:w-36"
                      />

                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#0B3154]">
                          O-Kart Special
                        </span>

                        <h3 className="mt-2 text-lg font-bold text-[#0B3154]">
                          {item.name}
                        </h3>

                        <p className="mt-1 text-sm text-[#78716C]">
                          ₹{item.price} per item
                        </p>

                        {/* QUANTITY CONTROLS */}
                        <div className="mt-4 flex w-fit items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 p-1.5">
                          <button
                            type="button"
                            onClick={() => decreaseQuantity(item.id)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-lg font-bold text-orange-600 shadow-sm transition hover:bg-orange-100"
                            aria-label={`Decrease ${item.name} quantity`}
                          >
                            −
                          </button>

                          <span className="min-w-6 text-center font-bold text-[#0B3154]">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() => increaseQuantity(item.id)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F47721] text-lg font-bold text-white shadow-sm transition hover:bg-orange-600"
                            aria-label={`Increase ${item.name} quantity`}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* PRICE AND REMOVE */}
                      <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                        <div className="text-right">
                          <p className="text-xs text-[#78716C]">
                            Item Total
                          </p>

                          <p className="text-2xl font-extrabold text-[#F47721]">
                            ₹{item.price * item.quantity}
                          </p>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-100"
                        >
                          🗑 Remove
                        </button>
                      </div>

                    </div>
                  </article>
                ))}

                {/* SHOPPING NOTE */}
                <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
                  <p className="text-sm font-semibold text-[#0B3154]">
                    ❤️ A little sweetness goes a long way!
                  </p>

                  <p className="mt-1 text-xs leading-5 text-[#78716C]">
                    Thank you for supporting the traditional flavours of Atreyapuram.
                  </p>
                </div>
              </div>

              {/* ORDER SUMMARY */}
              <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-5 sm:p-6">
                <h2 className="text-xl font-extrabold text-[#0B3154]">
                  Order Summary
                </h2>

                <p className="mt-1 text-sm text-[#78716C]">
                  Review your order before checkout.
                </p>

                <div className="my-6 space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#78716C]">
                      Subtotal ({cartCount} items)
                    </span>

                    <span className="font-semibold">
                      ₹{subtotal}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-[#78716C]">
                      Delivery Charges
                    </span>

                    <span className="font-semibold">
                      ₹{delivery}
                    </span>
                  </div>
                </div>

                <div className="border-t border-dashed border-slate-300 pt-5">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-[#0B3154]">
                      Total Amount
                    </span>

                    <span className="text-2xl font-extrabold text-[#F47721]">
                      ₹{total}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => navigate("/checkout")}
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F47721] px-5 py-4 font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-md"
                >
                  Proceed to Checkout →
                </button>

                <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#78716C]">
                  <span>🔒</span>
                  Secure checkout and payment
                </div>

                <button
                  onClick={() => navigate("/home")}
                  className="mt-4 w-full rounded-xl border border-[#0B3154] py-3 text-sm font-semibold text-[#0B3154] transition hover:bg-orange-50"
                >
                  Continue Shopping
                </button>
              </aside>
            </div>

            {/* RECOMMENDED PRODUCTS */}
            {recommendedProducts.length > 0 && (
              <section className="mt-14 border-t border-slate-200 pt-10">
                <div className="mb-7">
                  <p className="text-sm font-bold uppercase tracking-widest text-[#F47721]">
                    Discover More
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold text-[#0B3154] sm:text-3xl">
                    You May Also Love These
                  </h2>

                  <p className="mt-2 text-sm text-[#78716C]">
                    Explore more authentic flavours from Atreyapuram.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {recommendedProducts.map((product) => {
                    const cartItem = cart.find(
                      (item) => item.id === String(product.id)
                    );

                    const quantity = cartItem?.quantity ?? 0;

                    return (
                      <article
                        key={product.id}
                        className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg"
                      >
                        <div className="overflow-hidden bg-orange-50">
                          <img
                            src={product.image}
                            alt={product.name}
                            loading="lazy"
                            className="h-48 w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        </div>

                        <div className="p-4">
                          <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#0B3154]">
                            {product.category}
                          </span>

                          <h3 className="mt-3 min-h-12 font-bold leading-snug text-[#0B3154]">
                            {product.name}
                          </h3>

                          <p className="mt-2 line-clamp-2 text-sm text-[#78716C]">
                            {product.description}
                          </p>

                          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                            <span className="text-xl font-extrabold text-[#F47721]">
                              ₹{product.price}
                            </span>

                            {quantity === 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  addToCart({
                                    id: String(product.id),
                                    name: product.name,
                                    image: product.image,
                                    price: product.price,
                                    quantity: 1,
                                  })
                                }
                                className="rounded-lg bg-[#F47721] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600"
                              >
                                + Add to Cart
                              </button>
                            ) : (
                              <div className="flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 p-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    decreaseQuantity(String(product.id))
                                  }
                                  className="h-8 w-8 rounded-md bg-white font-bold text-orange-600"
                                  aria-label={`Decrease ${product.name} quantity`}
                                >
                                  −
                                </button>

                                <span className="min-w-5 text-center font-bold text-[#0B3154]">
                                  {quantity}
                                </span>

                                <button
                                  type="button"
                                  onClick={() =>
                                    increaseQuantity(String(product.id))
                                  }
                                  className="h-8 w-8 rounded-md bg-[#F47721] font-bold text-white"
                                  aria-label={`Increase ${product.name} quantity`}
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* CLEAR CART CONFIRMATION */}
      {showClearConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-xl font-bold text-[#0B3154]">
              Clear your cart?
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#78716C]">
              Are you sure you want to remove all products from your shopping cart?
            </p>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowClearConfirmation(false)}
                className="flex-1 rounded-lg border border-slate-300 py-3 font-semibold text-slate-600 hover:bg-slate-50"
              >
                Keep Items
              </button>

              <button
                onClick={() => {
                  clearCart();
                  setShowClearConfirmation(false);
                }}
                className="flex-1 rounded-lg bg-red-500 py-3 font-semibold text-white hover:bg-red-600"
              >
                Clear Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
