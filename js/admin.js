// NILE Shop — painel administrativo
const { createClient } = supabase;

const db = createClient(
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

function message(element, text, error = false) {
  element.textContent = text;
  element.className = error
    ? "text-sm mt-4 text-red-700"
    : "text-sm mt-4 text-green-700";
}

async function checkAdmin(user) {
  const { data, error } = await db
    .from("nile_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Não foi possível verificar a autorização.");
  }

  if (!data) {
    await db.auth.signOut();
    throw new Error("Esta conta não possui acesso administrativo.");
  }

  return true;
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
    .select("id,name,price,stock,image_url,active")
    .order("name");

  if (error) {
    productList.textContent = "Erro ao carregar produtos.";
    return;
  }

  if (!data.length) {
    productList.textContent = "Nenhum produto cadastrado.";
    return;
  }

  productList.innerHTML = "";

  data.forEach(product => {
    const item = document.createElement("div");

    item.className =
      "flex items-center gap-4 border border-espresso/15 rounded-xl p-3";

    if (product.image_url) {
      const img = document.createElement("img");
      img.src = product.image_url;
      img.alt = product.name;
      img.className = "w-16 h-16 object-cover rounded-lg";
      item.appendChild(img);
    }

    const info = document.createElement("div");

    info.innerHTML = `
      <p class="font-bold"></p>
      <p class="text-sm"></p>
      <p class="text-xs"></p>
    `;

    info.children[0].textContent = product.name;
    info.children[1].textContent =
      Number(product.price).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
      });

    info.children[2].textContent =
      `Estoque: ${product.stock} | ${product.active ? "Ativo" : "Inativo"}`;

    item.appendChild(info);
    productList.appendChild(item);
  });
}

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = document.getElementById("saveProductBtn");
  button.disabled = true;
  formMsg.textContent = "Cadastrando produto...";

  try {
    const name = document.getElementById("prodName").value.trim();
    const price = Number(document.getElementById("prodPrice").value);
    const category_id = document.getElementById("prodCategory").value;
    const stock = Number(document.getElementById("prodStock").value);
    const description = document.getElementById("prodDesc").value.trim();
    const file = document.getElementById("prodImage").files[0];

    let image_url = null;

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

    const { error } = await db
      .from("products")
      .insert({
        name,
        price,
        category_id,
        stock,
        description,
        image_url,
        active: true
      });

    if (error) {
      throw new Error("Erro ao cadastrar: " + error.message);
    }

    productForm.reset();
    document.getElementById("prodStock").value = 0;

    message(formMsg, "Produto cadastrado com sucesso!");
    await loadProducts();

  } catch (error) {
    message(formMsg, error.message, true);
  } finally {
    button.disabled = false;
  }
});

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
