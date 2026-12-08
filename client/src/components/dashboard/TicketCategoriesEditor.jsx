import { Plus, Trash2 } from 'lucide-react';

export default function TicketCategoriesEditor({
  maxCapacity,
  onMaxCapacityChange,
  regStartDate,
  onRegStartDateChange,
  regEndDate,
  onRegEndDateChange,
  categories,
  onCategoriesChange,
}) {
  function handleCategoryChange(index, field, value) {
    const updated = categories.map((cat, idx) =>
      idx === index ? { ...cat, [field]: value } : cat
    );
    onCategoriesChange(updated);
  }

  function addCategory() {
    onCategoriesChange([
      ...categories,
      { name: '', description: '', quantity: 50, bookedCount: 0 },
    ]);
  }

  function removeCategory(index) {
    if (categories.length <= 1) return;
    onCategoriesChange(categories.filter((_, idx) => idx !== index));
  }

  const totalCategorySeats = categories.reduce(
    (sum, cat) => sum + (Number(cat.quantity) || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="ticket-max-capacity"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Event Max Capacity *
          </label>
          <input
            id="ticket-max-capacity"
            type="number"
            min={1}
            value={maxCapacity}
            onChange={(e) => onMaxCapacityChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            required
          />
          <p className="mt-1 text-xs text-slate-500">
            Sum of category limits: <strong>{totalCategorySeats}</strong>
          </p>
        </div>

        <div>
          <label
            htmlFor="reg-start-date"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Registration Opens *
          </label>
          <input
            id="reg-start-date"
            type="datetime-local"
            value={regStartDate}
            onChange={(e) => onRegStartDateChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            required
          />
        </div>

        <div>
          <label
            htmlFor="reg-end-date"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Registration Closes *
          </label>
          <input
            id="reg-end-date"
            type="datetime-local"
            value={regEndDate}
            onChange={(e) => onRegEndDateChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            required
          />
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Free Ticket Categories
            </h3>
            <p className="text-xs text-slate-500">
              All registrations are free. Define passes and seat quotas.
            </p>
          </div>
          <button
            type="button"
            onClick={addCategory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Category</span>
          </button>
        </div>

        <div className="space-y-3">
          {categories.map((cat, idx) => (
            <div
              key={cat._id || `new-${idx}`}
              className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Category Name *
                </label>
                <input
                  type="text"
                  value={cat.name}
                  onChange={(e) => handleCategoryChange(idx, 'name', e.target.value)}
                  placeholder="e.g. General, Student Pass, VIP"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={cat.description || ''}
                  onChange={(e) => handleCategoryChange(idx, 'description', e.target.value)}
                  placeholder="Who is this pass for?"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Quantity * {cat.bookedCount > 0 && `(Booked: ${cat.bookedCount})`}
                </label>
                <input
                  type="number"
                  min={Math.max(1, cat.bookedCount || 0)}
                  value={cat.quantity}
                  onChange={(e) => handleCategoryChange(idx, 'quantity', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="flex justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() => removeCategory(idx)}
                  disabled={categories.length <= 1 || (cat.bookedCount || 0) > 0}
                  title={
                    cat.bookedCount > 0
                      ? 'Cannot delete category with existing registrations'
                      : 'Remove category'
                  }
                  className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
