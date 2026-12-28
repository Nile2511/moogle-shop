
// NILE Shop — catálogo Supabase, galeria otimizada e carrinho local.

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
let detailProduct = null;
let detailImageIndex = 0;
let cardImageIndexes = {};

// Cache global das imagens já carregadas.
const imageCache = new Map();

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

function categoryLabel(p) {
  return p.categoryLabel || categoryNames[p.category] || p.category || 'Outros';
}

const money = v => Number(v).toLocaleString('pt-BR', {
  style:'currency',
  currency:'BRL'
});

// Pré-carrega uma imagem e mantém no cache.
function preloadImage(url) {
  if (!url) return Promise.resolve(null);

  if (imageCache.has(url)) {
    return imageCache.get(url);
  }

  const promise = new Promise(resolve => {
    const img = new Image();

    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);

    img.src = url;
  });

  imageCache.set(url, promise);
  return promise;
}

// Pré-carrega as fotos dos produtos em segundo plano.
function preloadProductImages(productList) {
  const urls = productList.flatMap(p =>
    p.images?.length ? p.images : p.image ? [p.image] : []
  );

  [...new Set(urls)].forEach(url => preloadImage(url));
}

// Aguarda a foto estar pronta antes de trocar a imagem exibida.
async function showLoadedImage(imgElement, url) {
  if (!imgElement || !url) return;

  const cached = await preloadImage(url);

  if (!cached) {
    imgElement.src = url;
    return;
  }

  imgElement.src = cached.src;
}

// Carrega produtos e imagens adicionais do Supabase.
async function loadSupabaseProducts() {
  try {
    const url = window.NILE_SUPABASE_URL;
    const key = window.NILE_SUPABASE_KEY;

    if (!url || !key || url.includes('COLE_AQUI') || key.includes('COLE_AQUI')) return;

    if (!window.supabase?.createClient) {
      throw new Error('Biblioteca Supabase não carregou');
    }

    const client = window.supabase.createClient(url, key);

    const {data,error} = await client
      .from('products')
      .select('id,name,description,price,stock,image_url,category_id,active,categories(name,slug)')
      .eq('active',true)
      .order('created_at',{ascending:false});

    if (error) throw error;

    if (!data?.length) {
      products = demoProducts;
      renderProducts();
      return;
    }

    const productIds = data.map(p => p.id);

    let galleryData = [];

    const galleryResult = await client
      .from('product_images')
      .select('product_id,image_url,display_order')
      .in('product_id',productIds)
      .order('display_order',{ascending:true});

    if (!galleryResult.error) {
      galleryData = galleryResult.data || [];
    } else {
      console.warn('Não foi possível carregar a galeria.',galleryResult.error);
    }

    products = data.map(p => {
      const extraImages = galleryData
        .filter(img => String(img.product_id) === String(p.id))
        .map(img => img.image_url)
        .filter(Boolean);

      const allImages = [p.image_url,...extraImages].filter(Boolean);

      return {
        id:p.id,
        name:p.name,
        desc:p.description || 'Produto artesanal NILE.',
        price:Number(p.price),
        stock:Number(p.stock ?? 0),
        icon:'✧',
        image:p.image_url,
        images:[...new Set(allImages)],
        category:p.categories?.slug || 'outros',
        categoryLabel:p.categories?.name || 'Outros'
      };
    });

    // Inicia o download das fotos assim que os dados chegam.
    preloadProductImages(products);

    renderProducts();

  } catch(err) {
    console.warn('Catálogo Supabase não carregado; mantendo produtos demonstrativos.',err);
    products = demoProducts;
    renderProducts();
  }
}

// Cria o modal de detalhes automaticamente.
function createProductModal() {
  if (document.getElementById('productModal')) return;

  const modal = document.createElement('div');

  modal.id = 'productModal';
  modal.className = 'hidden fixed inset-0 z-[100] bg-black/70 p-4 items-center justify-center';

  modal.innerHTML = `
    <div class="bg-cream-light rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto relative shadow-2xl">

      <button onclick="closeProduct()"
        class="absolute top-3 right-3 z-20 bg-espresso text-cream rounded-full w-10 h-10 text-xl hover:bg-terracotta transition">
        ×
      </button>

      <div class="grid md:grid-cols-2 gap-6 p-5 sm:p-8">

        <div>
          <div class="relative w-full aspect-square bg-cream-dark rounded-xl overflow-hidden">

            <img id="detailMainImage"
              class="w-full h-full object-cover"
              alt="Imagem do produto">

            <button id="detailPrev"
              onclick="changeDetailImage(-1)"
              class="absolute left-3 top-1/2 -translate-y-1/2 bg-espresso/80 text-cream w-10 h-10 rounded-full text-2xl hover:bg-terracotta transition">
              ‹
            </button>

            <button id="detailNext"
              onclick="changeDetailImage(1)"
              class="absolute right-3 top-1/2 -translate-y-1/2 bg-espresso/80 text-cream w-10 h-10 rounded-full text-2xl hover:bg-terracotta transition">
              ›
            </button>
          </div>

          <div id="detailThumbnails" class="flex gap-2 mt-3 overflow-x-auto"></div>
        </div>

        <div class="flex flex-col justify-center">
          <span id="detailCategory"
            class="text-xs font-bold uppercase tracking-widest text-terracotta"></span>

          <h2 id="detailName"
            class="font-serif text-3xl font-bold mt-2 text-espresso"></h2>

          <strong id="detailPrice"
            class="text-2xl mt-5 text-espresso"></strong>

          <p id="detailDescription"
            class="text-sm leading-relaxed text-espresso/75 mt-5 whitespace-pre-line"></p>

          <p id="detailAvailability" class="text-sm mt-5 font-bold"></p>

          <button id="detailAddButton"
            class="mt-6 bg-espresso text-cream px-6 py-3 rounded-full font-bold hover:bg-terracotta transition">
            Adicionar à sacola
          </button>
        </div>

      </div>
    </div>
  `;

  modal.addEventListener('click',e => {
    if (e.target === modal) closeProduct();
  });

  document.body.appendChild(modal);
}

// Renderiza os cards.
function renderProducts() {
  const grid = document.getElementById('productGrid');
  if (!grid) return;

  const term = (document.getElementById('searchInput')?.value || '').trim().toLowerCase();

  const list = products.filter(p =>
    (activeCategory === 'todos' || p.category === activeCategory) &&
    (`${p.name} ${p.desc} ${categoryLabel(p)}`.toLowerCase().includes(term))
  );

  grid.innerHTML = list.map(p => {
    const images = p.images?.length ? p.images : p.image ? [p.image] : [];
    const available = Number(p.stock ?? 0) > 0;
    const imageIndex = cardImageIndexes[p.id] || 0;
    const currentImage = images[imageIndex] || images[0];

    return `
      <article class="product-card bg-cream-light rounded-2xl overflow-hidden border border-espresso/15 shadow-sm flex flex-col">

        <div class="product-art relative flex items-center justify-center text-6xl overflow-hidden cursor-pointer"
          style="height:320px"
          onclick="openProduct('${String(p.id)}')">

          ${currentImage
            ? `<img src="${currentImage}" alt="${p.name}" class="w-full h-full object-cover">`
            : `<span>${p.icon}</span>`
          }

          <span class="art-caption">NILE • ATELIÊ</span>

          ${images.length > 1 ? `
            <button onclick="event.stopPropagation();changeCardImage('${String(p.id)}',-1)"
              class="absolute left-3 top-1/2 -translate-y-1/2 bg-espresso/80 text-cream w-10 h-10 rounded-full text-2xl hover:bg-terracotta transition">
              ‹
            </button>

            <button onclick="event.stopPropagation();changeCardImage('${String(p.id)}',1)"
              class="absolute right-3 top-1/2 -translate-y-1/2 bg-espresso/80 text-cream w-10 h-10 rounded-full text-2xl hover:bg-terracotta transition">
              ›
            </button>

            <div class="absolute bottom-3 left-0 right-0 flex justify-center gap-2">
              ${images.map((_,i) => `
                <button onclick="event.stopPropagation();setCardImage('${String(p.id)}',${i})"
                  class="w-2.5 h-2.5 rounded-full border border-white ${i===imageIndex?'bg-white':'bg-black/30'}">
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="p-5 flex flex-col flex-1">
          <span class="text-[10px] font-bold uppercase tracking-widest text-terracotta">${categoryLabel(p)}</span>

          <h4 class="font-serif font-bold text-lg mt-1 cursor-pointer hover:text-terracotta transition"
            onclick="openProduct('${String(p.id)}')">${p.name}</h4>

          <p class="text-sm text-espresso/70 mt-2 flex-1">${p.desc}</p>

          <div class="flex items-center justify-between gap-3 mt-5">
            <strong class="text-lg">${money(p.price)}</strong>

            <button onclick="addToCart('${String(p.id)}')"
              ${!available?'disabled':''}
              class="bg-espresso text-cream px-4 py-2.5 rounded-full text-xs font-bold hover:bg-terracotta transition ${!available?'opacity-50 cursor-not-allowed':''}">
              ${available?'Adicionar +':'Esgotado'}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  document.getElementById('emptyProducts')?.classList.toggle('hidden',list.length > 0);

  const count = document.getElementById('productResultCount');
  if (count) count.textContent = `${list.length} ${list.length===1?'produto':'produtos'}`;
}

// Troca de foto no card.
function changeCardImage(id,direction) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;

  const images = p.images?.length ? p.images : p.image ? [p.image] : [];
  if (images.length <= 1) return;

  let index = cardImageIndexes[id] || 0;
  index = (index + direction + images.length) % images.length;
  cardImageIndexes[id] = index;

  renderProducts();
}

function setCardImage(id,index) {
  cardImageIndexes[id] = index;
  renderProducts();
}

// Abre detalhes do produto.
function openProduct(id) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;

  createProductModal();

  detailProduct = p;
  detailImageIndex = 0;

  document.getElementById('detailCategory').textContent = categoryLabel(p);
  document.getElementById('detailName').textContent = p.name;
  document.getElementById('detailPrice').textContent = money(p.price);
  document.getElementById('detailDescription').textContent = p.desc;

  const available = Number(p.stock ?? 0) > 0;

  document.getElementById('detailAvailability').textContent = available ? 'Disponível' : 'Esgotado';

  document.getElementById('detailAvailability').className =
    available ? 'text-sm mt-5 font-bold text-green-700' : 'text-sm mt-5 font-bold text-red-700';

  const addButton = document.getElementById('detailAddButton');
  addButton.disabled = !available;
  addButton.textContent = available ? 'Adicionar à sacola' : 'Produto esgotado';
  addButton.onclick = () => addToCart(p.id);

  updateDetailGallery();

  const modal = document.getElementById('productModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');

  document.body.style.overflow = 'hidden';
}

// Atualiza a imagem principal e miniaturas.
function updateDetailGallery() {
  if (!detailProduct) return;

  const images = detailProduct.images?.length
    ? detailProduct.images
    : detailProduct.image
      ? [detailProduct.image]
      : [];

  const mainImage = document.getElementById('detailMainImage');
  const prev = document.getElementById('detailPrev');
  const next = document.getElementById('detailNext');
  const thumbs = document.getElementById('detailThumbnails');

  if (images.length) {
    showLoadedImage(mainImage,images[detailImageIndex] || images[0]);
    mainImage.classList.remove('hidden');
  } else {
    mainImage.removeAttribute('src');
    mainImage.classList.add('hidden');
  }

  prev.classList.toggle('hidden',images.length <= 1);
  next.classList.toggle('hidden',images.length <= 1);

  thumbs.innerHTML = images.length > 1
    ? images.map((img,i) => `
        <button onclick="selectDetailImage(${i})"
          class="shrink-0 rounded-lg overflow-hidden border-2 ${i===detailImageIndex?'border-terracotta':'border-transparent'}">
          <img src="${img}" loading="eager" class="w-16 h-16 object-cover" alt="Miniatura ${i+1}">
        </button>
      `).join('')
    : '';
}

// Avança ou volta as fotos do modal.
function changeDetailImage(direction) {
  if (!detailProduct) return;

  const images = detailProduct.images?.length
    ? detailProduct.images
    : detailProduct.image
      ? [detailProduct.image]
      : [];

  if (images.length <= 1) return;

  detailImageIndex = (detailImageIndex + direction + images.length) % images.length;

  updateDetailGallery();
}

function selectDetailImage(index) {
  detailImageIndex = index;
  updateDetailGallery();
}

function closeProduct() {
  const modal = document.getElementById('productModal');
  if (!modal) return;

  modal.classList.add('hidden');
  modal.classList.remove('flex');

  document.body.style.overflow = '';
  detailProduct = null;
}

// Filtros e pesquisa.
function filterCategory(c) {
  activeCategory = c;

  document.querySelectorAll('.category-btn').forEach(b =>
    b.classList.toggle('active',b.dataset.cat===c)
  );

  const label = document.getElementById('activeFilterLabel');

  if (label) {
    label.innerHTML = `Selecionado: <strong class="text-espresso">${categoryNames[c]||c}</strong>`;
  }

  document.getElementById('resetFilterBtn')?.classList.toggle('hidden',c==='todos');

  const box = document.getElementById('categoryStatusBox');
  if (box) box.innerHTML = '';

  renderProducts();
}

function goCategory(c) {
  filterCategory(c);
  document.getElementById('categorias')?.scrollIntoView({behavior:'smooth'});
}

function applySearch() {
  renderProducts();
  document.getElementById('categorias')?.scrollIntoView({behavior:'smooth'});
}

// Carrinho e estoque.
function addToCart(id) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;

  if (Number(p.stock ?? 0) <= 0) {
    showToast('Este produto está esgotado.');
    return;
  }

  const item = cart.find(x => String(x.id) === String(id));

  if (item) {
    if (item.qty >= Number(p.stock)) {
      showToast('Quantidade máxima disponível atingida.');
      return;
    }
    item.qty++;
  } else {
    cart.push({...p,qty:1});
  }

  renderCart();
  showToast(`${p.name} adicionado à sacola`);
}

function changeQty(id,d) {
  const item = cart.find(x => String(x.id) === String(id));
  if (!item) return;

  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;

  item.qty += d;

  if (item.qty <= 0) {
    cart = cart.filter(x => String(x.id) !== String(id));
  } else if (item.qty > Number(p.stock)) {
    item.qty = Number(p.stock);
    showToast('Quantidade máxima disponível atingida.');
  }

  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(x => String(x.id) !== String(id));
  renderCart();
}

function renderCart() {
  const count = cart.reduce((s,i) => s+i.qty,0);
  const total = cart.reduce((s,i) => s+i.price*i.qty,0);

  document.getElementById('cartCount').textContent = count;
  document.getElementById('cartTotal').textContent = money(total);

  document.getElementById('cartItems').innerHTML = cart.length
    ? cart.map(i => `
        <div class="flex gap-3 items-start border-b border-espresso/10 pb-4">

          <div class="w-12 h-12 rounded-xl bg-cream-dark flex items-center justify-center text-2xl shrink-0 overflow-hidden">
            ${i.image?`<img src="${i.image}" class="w-full h-full object-cover">`:i.icon}
          </div>

          <div class="flex-1 min-w-0">
            <h4 class="font-bold text-sm">${i.name}</h4>
            <p class="text-xs text-terracotta mt-1">${money(i.price)} cada</p>

            <div class="flex items-center gap-2 mt-2">
              <button onclick="changeQty('${String(i.id)}',-1)" class="qty-btn">−</button>
              <span class="text-sm font-bold">${i.qty}</span>
              <button onclick="changeQty('${String(i.id)}',1)" class="qty-btn">+</button>
              <button onclick="removeFromCart('${String(i.id)}')" class="text-xs underline text-terracotta ml-2">Remover</button>
            </div>
          </div>

          <strong class="text-sm">${money(i.price*i.qty)}</strong>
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

// Toast.
let toastTimeout;

function showToast(msg) {
  const t = document.getElementById('toast');
  const m = document.getElementById('toastMessage');

  if (!t || !m) return;

  m.textContent = msg;
  t.classList.remove('translate-y-24','opacity-0');

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    t.classList.add('translate-y-24','opacity-0');
  },3200);
}

// Inicialização.
document.addEventListener('DOMContentLoaded',() => {
  createProductModal();
  renderProducts();
  renderCart();
  loadSupabaseProducts();

  const input = document.getElementById('searchInput');

  if (input) input.addEventListener('input',renderProducts);

  document.addEventListener('keydown',e => {
    if (e.key === 'Escape') closeProduct();
  });
});
