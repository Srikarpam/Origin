
import { useCallback, useEffect, useMemo, useState,type FormEvent } from "react";
import { auth } from "../lib/firebase";

const API_URL =
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api";

interface ProductOffer {
  campaignName?: string;
  discountPercent?: number;
  startAt?: string | null;
  endAt?: string | null;
  isActive?: boolean;
}

interface AdminProduct {
  _id: string;
  productId: string;
  name: string;
  price: number;
  category: string;
  isAvailable: boolean;
  offer?: ProductOffer;
  originalPrice?: number;
  sellingPrice?: number;
  discountPercent?: number;
  offerActive?: boolean;
}

type OfferStatus = "Active" | "Scheduled" | "Expired" | "Inactive";

interface OfferForm {
  productId: string;
  campaignName: string;
  discountPercent: string;
  startAt: string;
  endAt: string;
}

const emptyForm: OfferForm = {
  productId: "",
  campaignName: "",
  discountPercent: "10",
  startAt: "",
  endAt: "",
};

const formatDate = (value?: string | null) => {
  if (!value) return "Not set";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const toLocalDateTime = (value?: string | null) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

const getOfferStatus = (
  offer?: ProductOffer
): OfferStatus => {
  if (!offer || !offer.isActive) return "Inactive";

  if (!offer.startAt || !offer.endAt) return "Inactive";

  const now = Date.now();
  const start = new Date(offer.startAt).getTime();
  const end = new Date(offer.endAt).getTime();

  if (
    Number.isNaN(start) ||
    Number.isNaN(end) ||
    end <= start
  ) {
    return "Inactive";
  }

  if (now < start) return "Scheduled";
  if (now > end) return "Expired";

  return "Active";
};

const getStatusClasses = (status: OfferStatus) => {
  switch (status) {
    case "Active":
      return "bg-green-100 text-green-700";
    case "Scheduled":
      return "bg-blue-100 text-blue-700";
    case "Expired":
      return "bg-red-100 text-red-700";
    default:
      return "bg-stone-100 text-stone-600";
  }
};

function AdminOffersDashboard() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(
    null
  );
  const [form, setForm] = useState<OfferForm>(emptyForm);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const getAuthHeaders = useCallback(async () => {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please log in to access the admin dashboard.");
    }

    const token = await user.getIdToken();

    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/products`, {
        method: "GET",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load products.");
      }

      setProducts(result.products || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const selectedProduct = useMemo(
    () =>
      products.find(
        (product) => product.productId === form.productId
      ),
    [products, form.productId]
  );

  const discountedPrice = useMemo(() => {
    if (!selectedProduct) return 0;

    const percentage = Number(form.discountPercent);

    if (
      !Number.isFinite(percentage) ||
      percentage < 1 ||
      percentage > 90
    ) {
      return selectedProduct.price;
    }

    return Math.round(
      selectedProduct.price * (1 - percentage / 100)
    );
  }, [selectedProduct, form.discountPercent]);

  const offers = useMemo(() => {
    return products
      .filter(
        (product) =>
          product.offer &&
          (product.offer.campaignName ||
            product.offer.discountPercent ||
            product.offer.startAt ||
            product.offer.endAt)
      )
      .map((product) => ({
        ...product,
        status: getOfferStatus(product.offer),
      }));
  }, [products]);

  const activeCount = offers.filter(
    (product) => product.status === "Active"
  ).length;

  const scheduledCount = offers.filter(
    (product) => product.status === "Scheduled"
  ).length;

  const expiredCount = offers.filter(
    (product) => product.status === "Expired"
  ).length;

  const filteredOffers = offers.filter((product) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      product.name.toLowerCase().includes(searchText) ||
      (product.offer?.campaignName || "")
        .toLowerCase()
        .includes(searchText) ||
      product.productId.includes(searchText);

    const matchesStatus =
      statusFilter === "All" ||
      product.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const openCreateForm = () => {
    setEditingProductId(null);

    const firstAvailableProduct = products.find(
      (product) => product.isAvailable
    );

    setForm({
      ...emptyForm,
      productId: firstAvailableProduct?.productId || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (product: AdminProduct) => {
    setEditingProductId(product.productId);

    setForm({
      productId: product.productId,
      campaignName: product.offer?.campaignName || "",
      discountPercent: String(
        product.offer?.discountPercent || 10
      ),
      startAt: toLocalDateTime(product.offer?.startAt),
      endAt: toLocalDateTime(product.offer?.endAt),
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingProductId(null);
    setForm(emptyForm);
  };

  const handleFormChange = (
    field: keyof OfferForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSaveOffer = async (
  event: FormEvent<HTMLFormElement>
) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const discount = Number(form.discountPercent);

    if (!form.productId) {
      setError("Please select a product.");
      return;
    }

    if (!form.campaignName.trim()) {
      setError("Please enter a campaign name.");
      return;
    }

    if (
      !Number.isFinite(discount) ||
      discount < 1 ||
      discount > 90
    ) {
      setError("Discount must be between 1% and 90%.");
      return;
    }

    if (!form.startAt || !form.endAt) {
      setError("Please select both start and end dates.");
      return;
    }

    const startDate = new Date(form.startAt);
    const endDate = new Date(form.endAt);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate <= startDate
    ) {
      setError("End date must be later than the start date.");
      return;
    }

    try {
      setSaving(true);

      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_URL}/products/${encodeURIComponent(
          form.productId
        )}/offer`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            campaignName: form.campaignName.trim(),
            discountPercent: discount,
            startAt: startDate.toISOString(),
            endAt: endDate.toISOString(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save offer.");
      }

      setSuccess(
        editingProductId
          ? "Offer updated successfully."
          : "Offer created successfully."
      );

      setShowForm(false);
      setEditingProductId(null);
      setForm(emptyForm);

      await fetchProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save the offer."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleOffer = async (
    product: AdminProduct
  ) => {
    const currentActive = product.offer?.isActive === true;
    const nextActive = !currentActive;

    const confirmation = window.confirm(
      nextActive
        ? `Activate the offer for "${product.name}"?`
        : `Deactivate the offer for "${product.name}"?`
    );

    if (!confirmation) return;

    try {
      setError("");
      setSuccess("");

      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_URL}/products/${encodeURIComponent(
          product.productId
        )}/offer/status`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            isActive: nextActive,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update offer status."
        );
      }

      setSuccess(
        nextActive
          ? "Offer activated successfully."
          : "Offer deactivated successfully."
      );

      await fetchProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update offer status."
      );
    }
  };

  const handleDeleteOffer = async (product: AdminProduct) => {
    const confirmation = window.confirm(
      `Are you sure you want to remove the offer "${product.offer?.campaignName}" from "${product.name}"?`
    );

    if (!confirmation) return;

    try {
      setError("");
      setSuccess("");

      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_URL}/products/${encodeURIComponent(
          product.productId
        )}/offer`,
        {
          method: "DELETE",
          headers,
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to remove offer.");
      }

      setSuccess("Offer removed successfully.");

      await fetchProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove the offer."
      );
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-orange-600">
              O-Kart Admin
            </p>

            <h1 className="text-3xl font-bold text-[#0B3154]">
              Offers & Promotions
            </h1>

            <p className="mt-2 text-sm text-stone-500">
              Create and manage discounts for your Pootharekulu products.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            disabled={products.length === 0}
            className="rounded-lg bg-[#0B3154] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#16466f] disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Create New Offer
          </button>
        </div>

        {/* Notifications */}
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
          >
            {success}
          </div>
        )}

        {/* Summary cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            title="Total Offers"
            value={offers.length}
            description="Offers configured"
          />

          <SummaryCard
            title="Active Offers"
            value={activeCount}
            description="Currently applying discounts"
          />

          <SummaryCard
            title="Scheduled Offers"
            value={scheduledCount}
            description="Waiting for start date"
          />

          <SummaryCard
            title="Expired Offers"
            value={expiredCount}
            description="Past their end date"
          />
        </div>

        {/* Create/Edit form */}
        {showForm && (
          <div className="mb-8 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#0B3154]">
                  {editingProductId
                    ? "Edit Offer"
                    : "Create New Offer"}
                </h2>

                <p className="mt-1 text-sm text-stone-500">
                  Configure the discount and campaign duration.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg px-3 py-2 text-sm font-medium text-stone-500 hover:bg-stone-100 disabled:opacity-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveOffer}>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {/* Product */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-stone-700">
                    Select Product
                  </label>

                  <select
                    required
                    value={form.productId}
                    disabled={!!editingProductId || saving}
                    onChange={(event) =>
                      handleFormChange(
                        "productId",
                        event.target.value
                      )
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-4 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:bg-stone-100"
                  >
                    <option value="">Choose a product</option>

                    {products
                      .filter(
                        (product) =>
                          product.isAvailable &&
                          (editingProductId === product.productId ||
                            !offers.some(
                              (offer) =>
                                offer.productId === product.productId
                            ))
                      )
                      .map((product) => (
                        <option
                          key={product.productId}
                          value={product.productId}
                        >
                          {product.name} — ₹{product.price}
                        </option>
                      ))}
                  </select>

                  {editingProductId && (
                    <p className="mt-1 text-xs text-stone-500">
                      Product selection cannot be changed while editing.
                    </p>
                  )}
                </div>

                {/* Campaign name */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-stone-700">
                    Campaign Name
                  </label>

                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={form.campaignName}
                    disabled={saving}
                    onChange={(event) =>
                      handleFormChange(
                        "campaignName",
                        event.target.value
                      )
                    }
                    placeholder="Example: New Year Special"
                    className="w-full rounded-lg border border-stone-300 px-4 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>

                {/* Discount */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-stone-700">
                    Discount Percentage
                  </label>

                  <div className="relative">
                    <input
                      type="number"
                      required
                      min="1"
                      max="90"
                      step="1"
                      value={form.discountPercent}
                      disabled={saving}
                      onChange={(event) =>
                        handleFormChange(
                          "discountPercent",
                          event.target.value
                        )
                      }
                      className="w-full rounded-lg border border-stone-300 px-4 py-3 pr-12 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />

                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-500">
                      %
                    </span>
                  </div>
                </div>

                {/* Start date */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-stone-700">
                    Offer Start Date & Time
                  </label>

                  <input
                    type="datetime-local"
                    required
                    value={form.startAt}
                    disabled={saving}
                    onChange={(event) =>
                      handleFormChange("startAt", event.target.value)
                    }
                    className="w-full rounded-lg border border-stone-300 px-4 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>

                {/* End date */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-stone-700">
                    Offer End Date & Time
                  </label>

                  <input
                    type="datetime-local"
                    required
                    value={form.endAt}
                    disabled={saving}
                    onChange={(event) =>
                      handleFormChange("endAt", event.target.value)
                    }
                    className="w-full rounded-lg border border-stone-300 px-4 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>
              </div>

              {/* Price preview */}
              {selectedProduct && (
                <div className="mt-6 rounded-xl border border-orange-100 bg-orange-50 p-4">
                  <p className="mb-3 text-sm font-semibold text-[#0B3154]">
                    Discounted Price Preview
                  </p>

                  <div className="flex flex-wrap items-center gap-4">
                    <div>
                      <p className="text-xs text-stone-500">
                        Original Price
                      </p>

                      <p className="text-lg font-semibold text-stone-500">
                        ₹{selectedProduct.price}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-stone-500">
                        Discount
                      </p>

                      <p className="text-lg font-semibold text-orange-600">
                        {Number(form.discountPercent) || 0}% OFF
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-stone-500">
                        New Selling Price
                      </p>

                      <p className="text-2xl font-bold text-green-700">
                        ₹{discountedPrice}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-lg border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-600 hover:bg-stone-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-orange-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingProductId
                      ? "Update Offer"
                      : "Create Offer"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Offers table */}
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-stone-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#0B3154]">
                Manage Offers
              </h2>

              <p className="mt-1 text-sm text-stone-500">
                View and manage your product promotions.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void fetchProducts()}
              disabled={loading}
              className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-50 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {/* Search and filter */}
          <div className="grid grid-cols-1 gap-3 border-b border-stone-100 p-5 sm:grid-cols-2">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search product or campaign..."
              className="w-full rounded-lg border border-stone-300 px-4 py-3 text-sm outline-none focus:border-orange-500"
            />

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-4 py-3 text-sm outline-none focus:border-orange-500"
            >
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Expired">Expired</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-stone-500">
              Loading offers...
            </div>
          ) : filteredOffers.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mb-3 text-4xl">🏷️</div>

              <h3 className="font-semibold text-[#0B3154]">
                No offers found
              </h3>

              <p className="mt-2 text-sm text-stone-500">
                Create an offer or change your search and filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="px-5 py-4">Product</th>
                    <th className="px-5 py-4">Campaign</th>
                    <th className="px-5 py-4">Discount</th>
                    <th className="px-5 py-4">Selling Price</th>
                    <th className="px-5 py-4">Duration</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-stone-100">
                  {filteredOffers.map((product) => {
                    const status = product.status;
                    const discount =
                      product.offer?.discountPercent || 0;

                    const sellingPrice = Math.round(
                      product.price * (1 - discount / 100)
                    );

                    return (
                      <tr
                        key={product.productId}
                        className="hover:bg-stone-50"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#0B3154]">
                            {product.name}
                          </p>

                          <p className="mt-1 text-xs text-stone-500">
                            Product ID: {product.productId}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-stone-700">
                          {product.offer?.campaignName || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <span className="font-semibold text-orange-600">
                            {discount}%
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-semibold text-green-700">
                            ₹{sellingPrice}
                          </p>

                          <p className="text-xs text-stone-400 line-through">
                            ₹{product.price}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-xs text-stone-600">
                          <p>
                            Start: {formatDate(product.offer?.startAt)}
                          </p>

                          <p className="mt-1">
                            End: {formatDate(product.offer?.endAt)}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(product)}
                              className="rounded-md border border-stone-300 px-3 py-2 text-xs font-semibold text-[#0B3154] hover:bg-stone-100"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                void handleToggleOffer(product)
                              }
                              className="rounded-md border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                            >
                              {product.offer?.isActive
                                ? "Deactivate"
                                : "Activate"}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteOffer(product)
                              }
                              className="rounded-md border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-5 text-xs text-stone-400">
          Offer prices are calculated from the original product price.
          Scheduled offers become applicable automatically during their
          configured date and time window.
        </p>
      </div>
    </div>
  );
}

interface SummaryCardProps {
  title: string;
  value: number;
  description: string;
}

function SummaryCard({
  title,
  value,
  description,
}: SummaryCardProps) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-stone-500">{title}</p>

      <p className="mt-3 text-3xl font-bold text-[#0B3154]">
        {value}
      </p>

      <p className="mt-2 text-xs text-stone-400">{description}</p>
    </div>
  );
}

export default AdminOffersDashboard;
