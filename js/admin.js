
// NILE Shop — painel administrativo completo
// NILE Admin - edição e exclusão de produtos

const db = supabase.createClient(
  window.NILE_SUPABASE_URL,
  window.NILE_SUPABASE_KEY
);

const loginPanel = document.getElementById("loginPanel");
const adminPanel = document.getElementById("adminPanel");
const loginForm = document.getElementById("loginForm");
const loginMsg = document.getElementById("loginMsg");
const adminEmail = document.getElementById("adminEmail");
const logoutBtn = document.getElementById("logoutBtn");

const productForm = document.getElementById("productForm");
const productList = document.getElementById("productList");
const formMsg = document.getElementById("formMsg");
const saveButton = document.getElementById("saveProductBtn");

let editingProductId = null;
let editingProductActive = true;
let productsCache = [];

function message(element, text, error = false) {
  element.textContent = text;
  element.className = error
    ? "text-sm mt-4 text-red-700"
    : "text-sm mt-4 text-green-700";
}

function resetForm() {
  productForm.reset();
  document.getElementById("prodStock").value = 0;

  editingProductId = null;
  editingProductActive = true;

  saveButton.textContent = "Enviar foto e cadastrar produto";
  formMsg.textContent = "";

  const cancelButton = document.getElementById("cancelEditBtn");
  if (cancelButton) cancelButton.classList.add("hidden");
}

async function checkAdmin(user) {
  const { data, error } = await db
    .from("nile_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Erro ao verificar autorização administrativa.");
  }

  if (!data) {
    await db.auth.signOut();
    throw new Error("Esta conta não possui acesso administrativo.");
  }
}

async function showAdmin(user) {
  await checkAdmin(user);

  loginPanel.classList.add("hidden");
  adminPanel.classList.remove("hidden");
  adminEmail.textContent = user.email || "Administrador";

  await loadCategories();
  await loadProducts();
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginMsg.textContent = "Entrando...";

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    message(loginMsg, "E-mail ou senha inválidos.", true);
    return;
  }

  try {
    await showAdmin(data.user);
  } catch (err) {
    message(loginMsg, err.message, true);
  }
});

logoutBtn.addEventListener("click", async () => {
  await db.auth.signOut();
  adminPanel.classList.add("hidden");
  loginPanel.classList.remove("hidden");
});

async function loadCategories() {
  const select = document.getElementById("prodCategory");

  const { data, error } = await db
    .from("categories")
    .select("id,name")
    .order("name");

  if (error) {
    select.innerHTML = '<option value="">Erro ao carregar</option>';
    return;
  }

  select.innerHTML = '<option value="">Selecione uma categoria</option>';

  data.forEach(category => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    select.appendChild(option);
  });
}

async function loadProducts() {
  productList.innerHTML = "<p>Carregando produtos...</p>";

  const { data, error } = await db
    .from("products")
    .select("id,name,description,price,stock,image_url,active,category_id")
    .order("name");

  if (error) {
    productList.textContent = "Erro ao carregar produtos.";
    return;
  }

  productsCache = data || [];

  if (!productsCache.length) {
    productList.textContent = "Nenhum produto cadastrado.";
    return;
  }

  productList.innerHTML = "";

  productsCache.forEach(product => {
    const item = document.createElement("div");

    item.className =
      "flex flex-wrap items-center gap-4 border border-espresso/15 rounded-xl p-3";

    if (product.image_url) {
      const img = document.createElement("img");
      img.src = product.image_url;
      img.alt = product.name;
      img.className = "w-20 h-20 object-cover rounded-lg";
      item.appendChild(img);
    }

    const info = document.createElement("div");
    info.className = "flex-1 min-w-40";

    const name = document.createElement("p");
    name.className = "font-bold";
    name.textContent = product.name;

    const price = document.createElement("p");
    price.className = "text-sm";
    price.textContent = Number(product.price).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });

    const details = document.createElement("p");
    details.className = "text-xs text-espresso/70";
    details.textContent =
      `Estoque: ${product.stock} | ${product.active ? "Ativo" : "Inativo"}`;

    info.append(name, price, details);
    item.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "flex gap-2";

    const editBtn = document.createElement("button");
    editBtn.textContent = "Editar";
    editBtn.className =
      "bg-espresso text-cream rounded-full px-4 py-2 text-sm font-bold";
    editBtn.dataset.action = "edit";
    editBtn.dataset.id = product.id;

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Excluir";
    deleteBtn.className =
      "border border-red-300 text-red-700 rounded-full px-4 py-2 text-sm font-bold";
    deleteBtn.dataset.action = "delete";
    deleteBtn.dataset.id = product.id;

    actions.append(editBtn, deleteBtn);
    item.appendChild(actions);
    productList.appendChild(item);
  });
}

// Criar botão de cancelar edição
let cancelButton = document.getElementById("cancelEditBtn");

if (!cancelButton) {
  cancelButton = document.createElement("button");
  cancelButton.id = "cancelEditBtn";
  cancelButton.type = "button";
  cancelButton.textContent = "Cancelar edição";
  cancelButton.className =
    "border border-espresso/25 rounded-full px-5 py-3 font-semibold hidden";

  saveButton.parentElement.appendChild(cancelButton);
}

cancelButton.addEventListener("click", resetForm);

// Editar ou excluir produto
productList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const product = productsCache.find(
    item => String(item.id) === button.dataset.id
  );

  if (!product) return;

  if (button.dataset.action === "edit") {
    editingProductId = product.id;
    editingProductActive = product.active;

    document.getElementById("prodName").value = product.name;
    document.getElementById("prodPrice").value = product.price;
    document.getElementById("prodCategory").value = product.category_id || "";
    document.getElementById("prodStock").value = product.stock;
    document.getElementById("prodDesc").value = product.description || "";
    document.getElementById("prodImage").value = "";

    saveButton.textContent = "Salvar alterações";
    cancelButton.classList.remove("hidden");

    message(formMsg, "Editando: " + product.name);

    productForm.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  if (button.dataset.action === "delete") {
    const confirmed = confirm(
      `Tem certeza que deseja excluir "${product.name}"? Essa ação não pode ser desfeita.`
    );

    if (!confirmed) return;

    button.disabled = true;

    const { error } = await db
      .from("products")
      .delete()
      .eq("id", product.id);

    if (error) {
      alert("Erro ao excluir produto: " + error.message);
      button.disabled = false;
      return;
    }

    if (editingProductId === product.id) {
      resetForm();
    }

    await loadProducts();
  }
});

// Cadastro e edição
productForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  saveButton.disabled = true;
  formMsg.textContent = "Salvando produto...";

  try {
    const name = document.getElementById("prodName").value.trim();
    const price = Number(document.getElementById("prodPrice").value);
    const category_id = document.getElementById("prodCategory").value;
    const stock = Number(document.getElementById("prodStock").value);
    const description = document.getElementById("prodDesc").value.trim();
    const file = document.getElementById("prodImage").files[0];

    if (!name || !category_id || price < 0 || stock < 0) {
      throw new Error("Confira os campos obrigatórios.");
    }

    let image_url = null;

    if (editingProductId) {
      const oldProduct = productsCache.find(
        item => item.id === editingProductId
      );

      image_url = oldProduct?.image_url || null;
    }

    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("A imagem deve ter no máximo 5 MB.");
      }

      const extension = file.name.split(".").pop().toLowerCase();
      const filePath = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await db.storage
        .from("nile-products")
        .upload(filePath, file);

      if (uploadError) {
        throw new Error("Erro ao enviar foto: " + uploadError.message);
      }

      const { data: imageData } = db.storage
        .from("nile-products")
        .getPublicUrl(filePath);

      image_url = imageData.publicUrl;
    }

    const productData = {
      name,
      price,
      category_id,
      stock,
      description,
      image_url,
      active: editingProductId ? editingProductActive : true
    };

    let result;

    if (editingProductId) {
      result = await db
        .from("products")
        .update(productData)
        .eq("id", editingProductId);
    } else {
      result = await db
        .from("products")
        .insert(productData);
    }

    if (result.error) {
      throw new Error(result.error.message);
    }

    message(
      formMsg,
      editingProductId
        ? "Produto atualizado com sucesso!"
        : "Produto cadastrado com sucesso!"
    );

    resetForm();
    await loadProducts();

  } catch (error) {
    message(formMsg, error.message, true);
  } finally {
    saveButton.disabled = false;
  }
});

// Restaurar sessão existente
db.auth.getSession().then(async ({ data }) => {
  if (data.session) {
    try {
      await showAdmin(data.session.user);
    } catch (error) {
      loginPanel.classList.remove("hidden");
      adminPanel.classList.add("hidden");
      message(loginMsg, error.message, true);
    }
  }
});
