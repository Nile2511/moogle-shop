
// NILE Shop — painel administrativo completo
// Login, cadastro, edição, exclusão e galeria de fotos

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

const imageInput = document.getElementById("prodImage");

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 5;
const STORAGE_BUCKET = "nile-products";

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

  saveButton.textContent = "Enviar fotos e cadastrar produto";
  formMsg.textContent = "";

  const cancelButton = document.getElementById("cancelEditBtn");

  if (cancelButton) {
    cancelButton.classList.add("hidden");
  }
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

  (data || []).forEach(category => {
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

// Botão cancelar edição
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

    document.getElementById("prodCategory").value =
      product.category_id || "";

    document.getElementById("prodStock").value = product.stock;

    document.getElementById("prodDesc").value =
      product.description || "";

    imageInput.value = "";

    saveButton.textContent = "Salvar alterações";

    cancelButton.classList.remove("hidden");

    message(
      formMsg,
      "Editando: " + product.name +
      ". As novas fotos serão adicionadas à galeria."
    );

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

    if (String(editingProductId) === String(product.id)) {
      resetForm();
    }

    await loadProducts();
  }
});

// Validar imagens selecionadas
function validateImages(files) {
  if (files.length > MAX_IMAGES) {
    throw new Error(`Selecione no máximo ${MAX_IMAGES} fotos por vez.`);
  }

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      throw new Error(`O arquivo "${file.name}" não é uma imagem válida.`);
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new Error(`A foto "${file.name}" ultrapassa o limite de 5 MB.`);
    }
  }
}

// Upload de uma foto
async function uploadImage(file, productId) {
  const extension = file.name.split(".").pop().toLowerCase();

  const safeExtension = extension.replace(/[^a-z0-9]/g, "") || "jpg";

  const filePath =
    `products/${productId}/${Date.now()}-${crypto.randomUUID()}.${safeExtension}`;

  const { error: uploadError } = await db.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type
    });

  if (uploadError) {
    throw new Error(
      `Erro ao enviar "${file.name}": ${uploadError.message}`
    );
  }

  const { data } = db.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(filePath);

  return data.publicUrl;
}

// Salvar fotos na tabela product_images
async function saveGalleryImages(productId, imageUrls) {
  if (!imageUrls.length) return;

  const { data: existingImages, error: readError } = await db
    .from("product_images")
    .select("display_order")
    .eq("product_id", productId)
    .order("display_order", { ascending: false });

  if (readError) {
    throw new Error(
      "Produto salvo, mas não foi possível consultar a galeria: " +
      readError.message
    );
  }

  const nextOrder = existingImages?.length
    ? existingImages[0].display_order + 1
    : 0;

  const rows = imageUrls.map((url, index) => ({
    product_id: productId,
    image_url: url,
    display_order: nextOrder + index
  }));

  const { error: insertError } = await db
    .from("product_images")
    .insert(rows);

  if (insertError) {
    throw new Error(
      "Produto salvo, mas houve erro ao gravar as fotos na galeria: " +
      insertError.message
    );
  }
}

// Cadastro e edição de produto
productForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  saveButton.disabled = true;

  try {
    const name = document.getElementById("prodName").value.trim();

    const price = Number(
      document.getElementById("prodPrice").value
    );

    const category_id =
      document.getElementById("prodCategory").value;

    const stock = Number(
      document.getElementById("prodStock").value
    );

    const description =
      document.getElementById("prodDesc").value.trim();

    const files = Array.from(imageInput.files || []);

    validateImages(files);

    if (
      !name ||
      !category_id ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isFinite(stock) ||
      stock < 0
    ) {
      throw new Error("Confira os campos obrigatórios.");
    }

    let image_url = null;

    if (editingProductId) {
      const oldProduct = productsCache.find(
        item => String(item.id) === String(editingProductId)
      );

      image_url = oldProduct?.image_url || null;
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

    let productId = editingProductId;

    if (editingProductId) {
      message(formMsg, "Atualizando produto...");

      const { error } = await db
        .from("products")
        .update(productData)
        .eq("id", editingProductId);

      if (error) {
        throw new Error("Erro ao atualizar produto: " + error.message);
      }
    } else {
      message(formMsg, "Cadastrando produto...");

      const { data, error } = await db
        .from("products")
        .insert(productData)
        .select("id")
        .single();

      if (error) {
        throw new Error("Erro ao cadastrar produto: " + error.message);
      }

      productId = data.id;
    }

    if (files.length) {
      message(formMsg, `Enviando ${files.length} foto(s)...`);

      const uploadedUrls = [];

      for (const file of files) {
        const url = await uploadImage(file, productId);
        uploadedUrls.push(url);
      }

      // Primeira foto enviada passa a ser a imagem principal
      const newMainImage = uploadedUrls[0];

      const { error: updateImageError } = await db
        .from("products")
        .update({
          image_url: newMainImage
        })
        .eq("id", productId);

      if (updateImageError) {
        throw new Error(
          "Fotos enviadas, mas houve erro ao definir a imagem principal: " +
          updateImageError.message
        );
      }

      // Todas as fotos são registradas na galeria
      await saveGalleryImages(productId, uploadedUrls);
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
