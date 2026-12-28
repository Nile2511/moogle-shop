
 // NILE Shop — catálogo, galeria, detalhes e sacola Supabase

let products = [
  {id:1,name:'Bolsa Élfica — edição artesanal',category:'bolsas',price:89.90,icon:'✧',desc:'Bolsa autoral inspirada em mundos de fantasia.'},
  {id:2,name:'Necessaire Aventurera',category:'necessaires',price:49.90,icon:'▱',desc:'Peça prática para levar seus itens essenciais.'},
  {id:3,name:'Vela Bosque Encantado',category:'velas',price:35,icon:'♨',desc:'Aroma aconchegante para criar seu próprio refúgio.'},
  {id:4,name:'Sabonete Lua de Carvalho',category:'sabonetes',price:18,icon:'✦',desc:'Saboaria artesanal com identidade fantástica.'},
  {id:5,name:'Kit Presente — Pequena Aventura',category:'kits',price:74.90,icon:'✧',desc:'Um combo criativo para presentear alguém especial.'},
  {id:6,name:'Mini Dragão — peça decorativa',category:'3dprint',price:29.90,icon:'⬡',desc:'Peça decorativa demonstrativa para a seção 3D.'}
];

let activeCategory = 'todos';
let cart = [];
let currentProduct = null;
let currentGalleryIndex = 0;

const demoProducts = [...products];

const categoryNames = {
  todos:'Todas as Categorias',
  bolsas:'Bolsas Artesanais',
  velas:'Velas Aromáticas',
  necessaires:'Necessaires',
  sabonetes:'Sabonetes Naturais',
  kits:'Kits Presenteáveis',
  '3dprint':'Impressão 3D',
  outros:'Outros'
};

const money = v => Number(v).toLocaleString('pt-BR', {
  style:'currency',
  currency:'BRL'
});

function categoryLabel(p) {
  return p.categoryLabel || categoryNames[p.category] || p.category || 'Outros';
}

// Carrega produtos e galeria do Supabase
async function loadSupabaseProducts() {
  try {
    const url = window.NILE_SUPABASE_URL;
    const key = window.NILE_SUPABASE_KEY;

    if (!url || !key || url.includes('COLE_AQUI') || key.includes('COLE_AQUI')) {
      return;
    }

    if (!window.supabase?.createClient) {
      throw new Error('Biblioteca Supabase não carregou');
    }

    const client = window.supabase.createClient(url, key);

    const { data, error } = await client
      .from('products')
      .select('id,name,description,price,stock,image_url,category_id,active,categories(name,slug)')
      .eq('active', true)
      .order('created_at', {ascending:false});

    if (error) throw error;

    if (data?.length) {
      const productIds = data.map(p => p.id);

      // Busca todas as fotos extras dos produtos
      const { data: galleryData, error: galleryError } = await client
        .from('product_images')
        .select('id,product_id,image_url,display_order')
        .in('product_id', productIds)
        .order('display_order', {ascending:true});

      if (galleryError) {
        console.warn('Não foi possível carregar as galerias:', galleryError.message);
      }

      const galleryMap = {};

      (galleryData || []).forEach(img => {
        if (!galleryMap[img.product_id]) {
          galleryMap[img.product_id] = [];
        }

        galleryMap[img.product_id].push(img.image_url);
      });

      products = data.map(p => {
        const extraImages = galleryMap[p.id] || [];

        // A imagem principal também participa da galeria
        const allImages = [
          p.image_url,
          ...extraImages
        ].filter(Boolean);

        // Evita repetir a imagem principal caso esteja registrada também
        const uniqueImages = [...new Set(allImages)];

        return {
          id:p.id,
          name:p.name,
          desc:p.description || 'Produto artesanal NILE.',
          price:Number(p.price),
          stock:Number(p.stock ?? 0),
          icon:'✧',
          image:p.image_url,
          images:uniqueImages,
          category:p.categories?.slug || 'outros',
          categoryLabel:p.categories?.name || 'Outros'
        };
      });

      renderProducts();
    } else {
      products = demoProducts;
      renderProducts();
    }

  } catch(err) {
    console.warn('Catálogo Supabase não carregado:', err);
    products = demoProducts;
    renderProducts();
  }
}

// Renderização dos cards com galeria
function renderProducts() {
  const term = (
    document.getElementById('searchInput')?.value || ''
  ).trim().toLowerCase();

  const list = products.filter(p =>
    (activeCategory === 'todos' || p.category === activeCategory) &&
    (`${p.name} ${p.desc} ${categoryLabel(p)}`.toLowerCase().includes(term))
  );

  document.getElementById('productGrid').innerHTML = list.map(p => {
    const images = p.images?.length
      ? p.images
      : p.image
        ? [p.image]
        : [];

    const hasGallery = images.length > 1;

    return `
      <article class="product-card bg-cream-light rounded-2xl overflow-hidden border border-espresso/15 shadow-sm flex flex-col group">

        <div class="product-art relative flex items-center justify-center text-6xl overflow-hidden"
             style="height:320px;background:#ead8b9">

          ${
            images.length
              ? `
                <img
                  id="card-image-${p.id}"
                  src="${images[0]}"
                  alt="${p.name}"
                  class="w-full h-full object-cover cursor-pointer transition-transform duration-500 group-hover:scale-[1.02]"
                  onclick="openProduct(${JSON.stringify(String(p.id))})"
                />
              `
              : `
                <div class="w-full h-full flex items-center justify-center cursor-pointer"
                     onclick="openProduct(${JSON.stringify(String(p.id))})">
                  ${p.icon || '✧'}
                </div>
              `
          }

          <span class="art-caption absolute bottom-3 left-3 bg-cream/90 text-espresso text-xs font-bold px-3 py-1.5 rounded-full">
            NILE • ATELIÊ
          </span>

          ${
            hasGallery
              ? `
                <button
                  type="button"
                  onclick="changeCardImage(${JSON.stringify(String(p.id))},-1)"
                  class="absolute left-3 top-1/2 -translate-y-1/2 bg-cream/90 hover:bg-cream text-espresso w-9 h-9 rounded-full shadow flex items-center justify-center text-xl"
                  aria-label="Foto anterior"
                >‹</button>

                <button
                  type="button"
                  onclick="changeCardImage(${JSON.stringify(String(p.id))},1)"
                  class="absolute right-3 top-1/2 -translate-y-1/2 bg-cream/90 hover:bg-cream text-espresso w-9 h-9 rounded-full shadow flex items-center justify-center text-xl"
                  aria-label="Próxima foto"
                >›</button>

                <div id="card-dots-${p.id}"
                     class="absolute bottom-4 right-3 flex gap-1.5">
                  ${images.map((_, i) => `
                    <span class="w-2 h-2 rounded-full ${i === 0 ? 'bg-cream' : 'bg-cream/50'}"></span>
                  `).join('')}
                </div>
              `
              : ''
          }

        </div>

        <div class="p-5 flex flex-col flex-1">

          <span class="text-[10px] font-bold uppercase tracking-widest text-terracotta">
            ${categoryLabel(p)}
          </span>

          <h4
            class="font-serif font-bold text-lg mt-1 cursor-pointer hover:text-terracotta transition"
            onclick="openProduct(${JSON.stringify(String(p.id))})"
          >
            ${p.name}
          </h4>

          <p class="text-sm text-espresso/70 mt-2 flex-1">
            ${p.desc}
          </p>

          <div class="flex items-center justify-between gap-3 mt-5">

            <strong class="text-lg">${money(p.price)}</strong>

            <button
              onclick="addToCart(${JSON.stringify(String(p.id))})"
              class="bg-espresso text-cream px-4 py-2.5 rounded-full text-xs font-bold hover:bg-terracotta transition"
            >
              Adicionar +
            </button>

          </div>

          ${
            p.stock !== undefined
              ? `<p class="text-[11px] text-espresso/60 mt-3">${p.stock > 0 ? `${p.stock} unidade(s) disponível(is)` : 'Consulte disponibilidade'}</p>`
              : ''
          }

        </div>
      </article>
    `;
  }).join('');

  // Inicializa os controles de cada card
  list.forEach(p => {
    cardImageIndexes[String(p.id)] = 0;
  });

  document.getElementById('emptyProducts').classList.toggle(
    'hidden',
    list.length > 0
  );

  document.getElementById('productResultCount').textContent =
    `${list.length} ${list.length === 1 ? 'produto' : 'produtos'}`;
}

// Índice da foto de cada card
const cardImageIndexes = {};

function changeCardImage(id, direction) {
  const product = products.find(p => String(p.id) === String(id));
  if (!product) return;

  const images = product.images?.length
    ? product.images
    : product.image
      ? [product.image]
      : [];

  if (images.length <= 1) return;

  let index = cardImageIndexes[String(id)] || 0;

  index = (index + direction + images.length) % images.length;

  cardImageIndexes[String(id)] = index;

  const img = document.getElementById(`card-image-${id}`);

  if (img) {
    img.src = images[index];
  }

  const dots = document.getElementById(`card-dots-${id}`);

  if (dots) {
    dots.innerHTML = images.map((_, i) => `
      <span class="w-2 h-2 rounded-full ${i === index ? 'bg-cream' : 'bg-cream/50'}"></span>
    `).join('');
  }
}

// Criar modal de produto
function createProductModal() {
  if (document.getElementById('productModal')) return;

  const modal = document.createElement('div');

  modal.id = 'productModal';

  modal.className =
    'fixed inset-0 z-[60] hidden items-center justify-center p-3 sm:p-6';

  modal.innerHTML = `
    <div
      class="absolute inset-0 bg-espresso/75 backdrop-blur-sm"
      onclick="closeProduct()"
    ></div>

    <div class="relative bg-cream-light w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl shadow-2xl border border-espresso/20">

      <button
        onclick="closeProduct()"
        class="absolute top-4 right-4 z-20 bg-cream/90 hover:bg-cream text-espresso w-10 h-10 rounded-full text-xl shadow"
        aria-label="Fechar produto"
      >✕</button>

      <div class="grid grid-cols-1 md:grid-cols-2">

        <div class="p-4 sm:p-6">

          <div class="relative rounded-2xl overflow-hidden bg-cream-dark"
               style="height:380px">

            <img
              id="detailMainImage"
              src=""
              alt=""
              class="w-full h-full object-cover"
            />

            <button
              id="detailPrev"
              onclick="changeDetailImage(-1)"
              class="absolute left-3 top-1/2 -translate-y-1/2 bg-cream/90 hover:bg-cream text-espresso w-10 h-10 rounded-full shadow text-2xl"
            >‹</button>

            <button
              id="detailNext"
              onclick="changeDetailImage(1)"
              class="absolute right-3 top-1/2 -translate-y-1/2 bg-cream/90 hover:bg-cream text-espresso w-10 h-10 rounded-full shadow text-2xl"
            >›</button>

          </div>

          <div id="detailThumbnails" class="flex gap-3 mt-4 overflow-x-auto pb-2"></div>

        </div>

        <div class="p-6 sm:p-10 flex flex-col justify-center">

          <span id="detailCategory"
                class="text-xs font-bold uppercase tracking-widest text-terracotta"></span>

          <h2 id="detailName"
              class="font-serif font-bold text-3xl sm:text-4xl text-espresso mt-3"></h2>

          <p id="detailPrice"
             class="text-2xl font-bold text-espresso mt-5"></p>

          <p id="detailStock"
             class="text-sm text-terracotta mt-2"></p>

          <div class="border-t border-espresso/15 my-6"></div>

          <h3 class="font-serif font-bold text-lg">Sobre esta peça</h3>

          <p id="detailDescription"
             class="text-espresso/75 leading-relaxed mt-3"></p>

          <button
            id="detailAddToCart"
            class="mt-8 w-full bg-espresso text-cream font-bold py-4 rounded-full hover:bg-terracotta transition"
          >
            Adicionar à sacola
          </button>

          <p class="text-xs text-espresso/55 text-center mt-3">
            Peça artesanal • NILE Shop
          </p>

        </div>

      </div>

    </div>
  `;

  document.body.appendChild(modal);
}

// Abrir detalhes do produto
function openProduct(id) {
  const product = products.find(p => String(p.id) === String(id));
  if (!product) return;

  currentProduct = product;
  currentGalleryIndex = 0;

  createProductModal();

  const modal = document.getElementById('productModal');

  const images = product.images?.length
    ? product.images
    : product.image
      ? [product.image]
      : [];

  document.getElementById('detailName').textContent = product.name;

  document.getElementById('detailCategory').textContent =
    categoryLabel(product);

  document.getElementById('detailPrice').textContent =
    money(product.price);

  document.getElementById('detailDescription').textContent =
    product.desc;

  document.getElementById('detailStock').textContent =
    product.stock > 0
      ? `${product.stock} unidade(s) disponível(is)`
      : 'Disponibilidade sob consulta';

  const mainImage = document.getElementById('detailMainImage');

  if (images.length) {
    mainImage.src = images[0];
    mainImage.alt = product.name;
    mainImage.classList.remove('hidden');
  } else {
    mainImage.src = '';
    mainImage.classList.add('hidden');
  }

  document.getElementById('detailPrev').classList.toggle(
    'hidden',
    images.length <= 1
  );

  document.getElementById('detailNext').classList.toggle(
    'hidden',
    images.length <= 1
  );

  const thumbnails = document.getElementById('detailThumbnails');

  thumbnails.innerHTML = images.map((url, index) => `
    <button
      onclick="selectDetailImage(${index})"
      class="detail-thumbnail shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 ${index === 0 ? 'border-terracotta' : 'border-espresso/15'}"
      aria-label="Ver foto ${index + 1}"
    >
      <img src="${url}" class="w-full h-full object-cover" alt="Foto ${index + 1}">
    </button>
  `).join('');

  document.getElementById('detailAddToCart').onclick = () => {
    addToCart(product.id);
    closeProduct();
  };

  modal.classList.remove('hidden');
  modal.classList.add('flex');

  document.body.style.overflow = 'hidden';
}

// Trocar foto da galeria
function changeDetailImage(direction) {
  if (!currentProduct) return;

  const images = currentProduct.images?.length
    ? currentProduct.images
    : currentProduct.image
      ? [currentProduct.image]
      : [];

  if (images.length <= 1) return;

  currentGalleryIndex =
    (currentGalleryIndex + direction + images.length) % images.length;

  updateDetailGallery();
}

function selectDetailImage(index) {
  currentGalleryIndex = index;
  updateDetailGallery();
}

function updateDetailGallery() {
  if (!currentProduct) return;

  const images = currentProduct.images?.length
    ? currentProduct.images
    : currentProduct.image
      ? [currentProduct.image]
      : [];

  document.getElementById('detailMainImage').src =
    images[currentGalleryIndex];

  document.querySelectorAll('.detail-thumbnail').forEach((button, index) => {
    button.classList.toggle(
      'border-terracotta',
      index === currentGalleryIndex
    );

    button.classList.toggle(
      'border-espresso/15',
      index !== currentGalleryIndex
    );
  });
}

// Fechar detalhes
function closeProduct() {
  const modal = document.getElementById('productModal');

  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  document.body.style.overflow = '';
  currentProduct = null;
}

// Navegação por teclado na galeria
document.addEventListener('keydown', event => {
  const modal = document.getElementById('productModal');

  if (!modal || modal.classList.contains('hidden')) return;

  if (event.key === 'Escape') {
    closeProduct();
  }

  if (event.key === 'ArrowRight') {
    changeDetailImage(1);
  }

  if (event.key === 'ArrowLeft') {
    changeDetailImage(-1);
  }
});

// Filtros e busca
function filterCategory(c) {
  activeCategory = c;

  document.querySelectorAll('.category-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.cat === c)
  );

  const label = document.getElementById('activeFilterLabel');

  if (label) {
    label.innerHTML =
      `Selecionado: <strong class="text-espresso">${categoryNames[c] || c}</strong>`;
  }

  document.getElementById('resetFilterBtn')?.classList.toggle(
    'hidden',
    c === 'todos'
  );

  const box = document.getElementById('categoryStatusBox');

  if (box) box.innerHTML = '';

  renderProducts();
}

function goCategory(c) {
  filterCategory(c);

  document.getElementById('categorias').scrollIntoView({
    behavior:'smooth'
  });
}

function applySearch() {
  renderProducts();

  document.getElementById('categorias').scrollIntoView({
    behavior:'smooth'
  });
}

// Sacola
function addToCart(id) {
  const p = products.find(x => String(x.id) === String(id));

  if (!p) return;

  const i = cart.find(x => String(x.id) === String(id));

  if (i) {
    i.qty++;
  } else {
    cart.push({...p, qty:1});
  }

  renderCart();
  showToast(`${p.name} adicionado à sacola`);
}

function changeQty(id, d) {
  const i = cart.find(x => String(x.id) === String(id));

  if (!i) return;

  i.qty += d;

  if (i.qty <= 0) {
    cart = cart.filter(x => String(x.id) !== String(id));
  }

  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(x => String(x.id) !== String(id));
  renderCart();
}

function renderCart() {
  const count = cart.reduce((s, i) => s + i.qty, 0);

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  document.getElementById('cartCount').textContent = count;

  document.getElementById('cartTotal').textContent = money(total);

  document.getElementById('cartItems').innerHTML = cart.length
    ? cart.map(i => `
      <div class="flex gap-3 items-start border-b border-espresso/10 pb-4">

        <div class="w-12 h-12 rounded-xl bg-cream-dark overflow-hidden flex items-center justify-center text-2xl shrink-0">
          ${
            i.image
              ? `<img src="${i.image}" class="w-full h-full object-cover" alt="${i.name}">`
              : i.icon
          }
        </div>

        <div class="flex-1 min-w-0">

          <h4 class="font-bold text-sm">${i.name}</h4>

          <p class="text-xs text-terracotta mt-1">${money(i.price)} cada</p>

          <div class="flex items-center gap-2 mt-2">

            <button onclick="changeQty(${JSON.stringify(String(i.id))},-1)" class="qty-btn">−</button>

            <span class="text-sm font-bold">${i.qty}</span>

            <button onclick="changeQty(${JSON.stringify(String(i.id))},1)" class="qty-btn">+</button>

            <button onclick="removeFromCart(${JSON.stringify(String(i.id))})" class="text-xs underline text-terracotta ml-2">Remover</button>

          </div>

        </div>

        <strong class="text-sm">${money(i.price * i.qty)}</strong>

      </div>
    `).join('')
    : `
      <div class="py-10 text-center space-y-3">
        <div class="w-14 h-14 mx-auto rounded-full bg-cream-dark/70 flex items-center justify-center text-2xl">▱</div>
        <h4 class="font-serif font-bold text-base">Sua sacola está vazia</h4>
        <p class="text-xs sm:text-sm max-w-xs mx-auto">Explore as peças do ateliê e adicione seus favoritos.</p>
      </div>
    `;
}

function toggleCart() {
  document.getElementById('cartDrawer')?.classList.toggle('hidden');
}

function checkoutDemo() {
  if (!cart.length) {
    showToast('Adicione um produto antes de finalizar.');
    return;
  }

  showToast('Carrinho funcionando! Checkout real será conectado na próxima etapa.');
}

// Toast
let toastTimeout;

function showToast(msg) {
  const t = document.getElementById('toast');
  const m = document.getElementById('toastMessage');

  if (!t || !m) return;

  m.textContent = msg;

  t.classList.remove('translate-y-24', 'opacity-0');

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    t.classList.add('translate-y-24', 'opacity-0');
  }, 3200);
}

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  renderProducts();
  renderCart();
  loadSupabaseProducts();

  const input = document.getElementById('searchInput');

  if (input) {
    input.addEventListener('input', renderProducts);
  }
});
