
/* NILE SHOP — CHECKOUT */

let checkoutSending = false;

// Cria o formulário de checkout
function createCheckoutModal() {
  if (document.getElementById("checkoutModal")) return;

  const modal = document.createElement("div");

  modal.id = "checkoutModal";
  modal.className =
    "hidden fixed inset-0 z-[200] bg-black/70 p-4 items-center justify-center";

  modal.innerHTML = `
    <div class="bg-cream-light rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">

      <div class="p-6 sm:p-8">

        <div class="flex items-center justify-between mb-6">
          <div>
            <span class="text-xs uppercase tracking-widest text-terracotta font-bold">
              NILE • ATELIÊ
            </span>
            <h2 class="font-serif text-3xl font-bold text-espresso mt-1">
              Finalizar pedido
            </h2>
          </div>

          <button onclick="closeCheckout()"
            class="w-10 h-10 rounded-full bg-espresso text-cream text-xl">
            ×
          </button>
        </div>

        <div id="checkoutSummary"
          class="bg-cream-dark rounded-xl p-4 mb-6">
        </div>

        <form id="checkoutForm" class="space-y-4">

          <h3 class="font-serif font-bold text-xl text-espresso">
            Seus dados
          </h3>

          <div>
            <label class="block text-sm font-bold mb-1">Nome completo *</label>
            <input name="customer_name" required maxlength="150"
              class="w-full rounded-xl border border-espresso/20 bg-white p-3 outline-none focus:border-terracotta">
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-bold mb-1">E-mail *</label>
              <input type="email" name="customer_email" required maxlength="200"
                class="w-full rounded-xl border border-espresso/20 bg-white p-3 outline-none focus:border-terracotta">
            </div>

            <div>
              <label class="block text-sm font-bold mb-1">Telefone *</label>
              <input name="customer_phone" required maxlength="30"
                class="w-full rounded-xl border border-espresso/20 bg-white p-3 outline-none focus:border-terracotta">
            </div>
          </div>

          <h3 class="font-serif font-bold text-xl text-espresso pt-3">
            Endereço de entrega
          </h3>

          <div class="grid sm:grid-cols-3 gap-4">
            <div class="sm:col-span-1">
              <label class="block text-sm font-bold mb-1">CEP *</label>
              <input name="customer_zipcode" required maxlength="15"
                class="w-full rounded-xl border border-espresso/20 bg-white p-3 outline-none focus:border-terracotta">
            </div>

            <div class="sm:col-span-2">
              <label class="block text-sm font-bold mb-1">Estado *</label>
              <input name="customer_state" required maxlength="50"
                placeholder="Ex.: SP"
                class="w-full rounded-xl border border-espresso/20 bg-white p-3 outline-none focus:border-terracotta">
            </div>
          </div>

          <div>
            <label class="block text-sm font-bold mb-1">Cidade *</label>
            <input name="customer_city" required maxlength="100"
              class="w-full rounded-xl border border-espresso/20 bg-white p-3 outline-none focus:border-terracotta">
          </div>

          <div>
            <label class="block text-sm font-bold mb-1">Rua / Avenida *</label>
            <input name="customer_address" required maxlength="200"
              class="w-full rounded-xl border border-espresso/20 bg-white p-3 outline-none focus:border-terracotta">
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-bold mb-1">Número *</label>
              <input name="customer_number" required maxlength="30"
                class="w-full rounded-xl border border-espresso/20 bg-white p-3 outline-none focus:border-terracotta">
            </div>

            <div>
              <label class="block text-sm font-bold mb-1">Complemento</label>
              <input name="customer_complement" maxlength="100"
                class="w-full rounded-xl border border-espresso/20 bg-white p-3 outline-none focus:border-terracotta">
            </div>
          </div>

          <div>
            <label class="block text-sm font-bold mb-1">Observações do pedido</label>
            <textarea name="notes" rows="3" maxlength="500"
              placeholder="Alguma informação adicional?"
              class="w-full rounded-xl border border-espresso/20 bg-white p-3 outline-none focus:border-terracotta"></textarea>
          </div>

          <p id="checkoutError"
            class="hidden text-sm text-red-700 font-bold"></p>

          <button id="checkoutSubmit"
            type="submit"
            class="w-full bg-espresso text-cream rounded-full py-4 font-bold hover:bg-terracotta transition">
            Confirmar pedido
          </button>

          <p class="text-xs text-espresso/60 text-center">
            O pedido será registrado e o pagamento será disponibilizado na próxima etapa.
          </p>

        </form>

        <div id="checkoutSuccess" class="hidden text-center py-10">
          <div class="text-5xl mb-4">✧</div>

          <h2 class="font-serif text-3xl font-bold text-espresso">
            Pedido registrado!
          </h2>

          <p class="mt-4 text-espresso/70">
            Seu pedido foi recebido pela NILE.
          </p>

          <p class="mt-4 font-bold text-terracotta">
            Número do pedido:
            <span id="checkoutOrderNumber"></span>
          </p>

          <p class="mt-3 text-sm text-espresso/70">
            O pagamento ainda não foi realizado.
          </p>

          <button onclick="finishCheckout()"
            class="mt-8 bg-espresso text-cream px-8 py-3 rounded-full font-bold hover:bg-terracotta transition">
            Continuar
          </button>
        </div>

      </div>
    </div>
  `;

  modal.addEventListener("click", e => {
    if (e.target === modal) closeCheckout();
  });

  document.body.appendChild(modal);

  document.getElementById("checkoutForm")
    .addEventListener("submit", submitCheckout);
}

// Abre checkout
window.checkoutDemo = function() {
  if (!cart.length) {
    showToast("Adicione um produto antes de finalizar.");
    return;
  }

  createCheckoutModal();

  const summary = document.getElementById("checkoutSummary");

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.qty,
    0
  );

  summary.innerHTML = `
    <div class="font-bold text-espresso mb-3">
      Resumo da sacola
    </div>

    ${cart.map(item => `
      <div class="flex justify-between gap-3 text-sm mb-2">
        <span>${item.qty}x ${item.name}</span>
        <span>${money(item.price * item.qty)}</span>
      </div>
    `).join("")}

    <div class="border-t border-espresso/20 pt-3 mt-3 flex justify-between font-bold">
      <span>Total dos produtos</span>
      <span>${money(total)}</span>
    </div>

    <p class="text-xs text-espresso/60 mt-2">
      Frete ainda não calculado.
    </p>
  `;

  document.getElementById("checkoutForm").classList.remove("hidden");
  document.getElementById("checkoutSuccess").classList.add("hidden");

  const modal = document.getElementById("checkoutModal");

  modal.classList.remove("hidden");
  modal.classList.add("flex");
};

// Envia pedido para a API
async function submitCheckout(event) {
  event.preventDefault();

  if (checkoutSending) return;

  if (!cart.length) {
    showToast("Sua sacola está vazia.");
    closeCheckout();
    return;
  }

  const form = document.getElementById("checkoutForm");
  const button = document.getElementById("checkoutSubmit");
  const errorBox = document.getElementById("checkoutError");

  errorBox.classList.add("hidden");

  const formData = new FormData(form);
  const customer = Object.fromEntries(formData.entries());

  // Enviamos somente ID e quantidade.
  // O servidor consulta os preços reais no Supabase.
  const items = cart.map(item => ({
    id: item.id,
    quantity: item.qty
  }));

  checkoutSending = true;
  button.disabled = true;
  button.textContent = "Registrando pedido...";
  button.classList.add("opacity-60");

  try {
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...customer,
        items
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.error || "Não foi possível registrar o pedido."
      );
    }

    document.getElementById("checkoutForm").classList.add("hidden");

    document.getElementById("checkoutOrderNumber").textContent =
      result.order_id;

    document.getElementById("checkoutSuccess").classList.remove("hidden");

    document.getElementById("checkoutSummary").innerHTML = `
      <div class="flex justify-between font-bold">
        <span>Total registrado</span>
        <span>${money(result.total)}</span>
      </div>
    `;

  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.remove("hidden");

  } finally {
    checkoutSending = false;
    button.disabled = false;
    button.textContent = "Confirmar pedido";
    button.classList.remove("opacity-60");
  }
}

// Fecha o modal
function closeCheckout() {
  const modal = document.getElementById("checkoutModal");

  if (!modal) return;

  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

// Finaliza após pedido registrado
function finishCheckout() {
  cart = [];

  renderCart();

  closeCheckout();

  document.getElementById("cartDrawer")?.classList.add("hidden");

  showToast("Pedido registrado com sucesso!");
}
