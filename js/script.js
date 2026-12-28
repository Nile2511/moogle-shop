// NILE Shop — catálogo Supabase com fallback demonstrativo e carrinho local.
let products=[
{id:1,name:'Bolsa Élfica — edição artesanal',category:'bolsas',price:89.90,icon:'✧',desc:'Bolsa autoral inspirada em mundos de fantasia.'},
{id:2,name:'Necessaire Aventurera',category:'necessaires',price:49.90,icon:'▱',desc:'Peça prática para levar seus itens essenciais.'},
{id:3,name:'Vela Bosque Encantado',category:'velas',price:35,icon:'♨',desc:'Aroma aconchegante para criar seu próprio refúgio.'},
{id:4,name:'Sabonete Lua de Carvalho',category:'sabonetes',price:18,icon:'✦',desc:'Saboaria artesanal com identidade fantástica.'},
{id:5,name:'Kit Presente — Pequena Aventura',category:'kits',price:74.90,icon:'✧',desc:'Um combo criativo para presentear alguém especial.'},
{id:6,name:'Mini Dragão — peça decorativa',category:'3dprint',price:29.90,icon:'⬡',desc:'Peça decorativa demonstrativa para a seção 3D.'}];
let activeCategory='todos',cart=[];
const demoProducts=[...products];
async function loadSupabaseProducts(){
  try {
    const url=window.NILE_SUPABASE_URL, key=window.NILE_SUPABASE_KEY;
    if(!url || !key || url.includes('COLE_AQUI') || key.includes('COLE_AQUI')) return;
    if(!window.supabase?.createClient) throw new Error('Biblioteca Supabase não carregou');
    const client=window.supabase.createClient(url,key);
    const {data,error}=await client.from('products').select('id,name,description,price,stock,image_url,category_id,active,categories(name,slug)').eq('active',true).order('created_at',{ascending:false});
    if(error) throw error;
    if(data?.length){
      products=data.map(p=>({id:p.id,name:p.name,desc:p.description||'Produto artesanal NILE.',price:Number(p.price),stock:Number(p.stock??0),icon:'✧',image:p.image_url,category:p.categories?.slug||'outros',categoryLabel:p.categories?.name||'Outros'}));
      renderProducts();
    } else { products=demoProducts; renderProducts(); }
  } catch(err) { console.warn('Catálogo Supabase não carregado; mantendo produtos demonstrativos.',err); products=demoProducts; renderProducts(); }
}
const categoryNames={todos:'Todas as Categorias',bolsas:'Bolsas Artesanais',velas:'Velas Aromáticas',necessaires:'Necessaires',sabonetes:'Sabonetes Naturais',kits:'Kits Presenteáveis','3dprint':'Impressão 3D',outros:'Outros'};
function categoryLabel(p){return p.categoryLabel||categoryNames[p.category]||p.category||'Outros';}
const money=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function renderProducts(){const term=(document.getElementById('searchInput')?.value||'').trim().toLowerCase();const list=products.filter(p=>(activeCategory==='todos'||p.category===activeCategory)&&(`${p.name} ${p.desc} ${categoryLabel(p)}`.toLowerCase().includes(term)));document.getElementById('productGrid').innerHTML=list.map(p=>`<article class="product-card bg-cream-light rounded-2xl overflow-hidden border border-espresso/15 shadow-sm flex flex-col"><div class="product-art flex items-center justify-center text-6xl">${p.image?`<img src="${p.image}" alt="${p.name}" class="w-full h-full object-cover">`:p.icon}<span class="art-caption">NILE • ATELIÊ</span></div><div class="p-5 flex flex-col flex-1"><span class="text-[10px] font-bold uppercase tracking-widest text-terracotta">${categoryLabel(p)}</span><h4 class="font-serif font-bold text-lg mt-1">${p.name}</h4><p class="text-sm text-espresso/70 mt-2 flex-1">${p.desc}</p><div class="flex items-center justify-between gap-3 mt-5"><strong class="text-lg">${money(p.price)}</strong><button onclick="addToCart(${p.id})" class="bg-espresso text-cream px-4 py-2.5 rounded-full text-xs font-bold hover:bg-terracotta transition">Adicionar +</button></div></div></article>`).join('');document.getElementById('emptyProducts').classList.toggle('hidden',list.length>0);document.getElementById('productResultCount').textContent=`${list.length} ${list.length===1?'produto':'produtos'}`;}
function filterCategory(c){activeCategory=c;document.querySelectorAll('.category-btn').forEach(b=>b.classList.toggle('active',b.dataset.cat===c));const label=document.getElementById('activeFilterLabel');if(label)label.innerHTML=`Selecionado: <strong class="text-espresso">${categoryNames[c]||c}</strong>`;document.getElementById('resetFilterBtn')?.classList.toggle('hidden',c==='todos');const box=document.getElementById('categoryStatusBox');if(box)box.innerHTML='';renderProducts();}
function goCategory(c){filterCategory(c);document.getElementById('categorias').scrollIntoView({behavior:'smooth'});}function applySearch(){renderProducts();document.getElementById('categorias').scrollIntoView({behavior:'smooth'});}
function addToCart(id){const p=products.find(x=>x.id===id);if(!p)return;const i=cart.find(x=>x.id===id);i?i.qty++:cart.push({...p,qty:1});renderCart();showToast(`${p.name} adicionado à sacola`);}
function changeQty(id,d){const i=cart.find(x=>x.id===id);if(!i)return;i.qty+=d;if(i.qty<=0)cart=cart.filter(x=>x.id!==id);renderCart();}function removeFromCart(id){cart=cart.filter(x=>x.id!==id);renderCart();}
function renderCart(){const count=cart.reduce((s,i)=>s+i.qty,0),total=cart.reduce((s,i)=>s+i.price*i.qty,0);document.getElementById('cartCount').textContent=count;document.getElementById('cartTotal').textContent=money(total);document.getElementById('cartItems').innerHTML=cart.length?cart.map(i=>`<div class="flex gap-3 items-start border-b border-espresso/10 pb-4"><div class="w-12 h-12 rounded-xl bg-cream-dark flex items-center justify-center text-2xl shrink-0">${i.icon}</div><div class="flex-1 min-w-0"><h4 class="font-bold text-sm">${i.name}</h4><p class="text-xs text-terracotta mt-1">${money(i.price)} cada</p><div class="flex items-center gap-2 mt-2"><button onclick="changeQty(${i.id},-1)" class="qty-btn">−</button><span class="text-sm font-bold">${i.qty}</span><button onclick="changeQty(${i.id},1)" class="qty-btn">+</button><button onclick="removeFromCart(${i.id})" class="text-xs underline text-terracotta ml-2">Remover</button></div></div><strong class="text-sm">${money(i.price*i.qty)}</strong></div>`).join(''):`<div class="py-10 text-center space-y-3"><div class="w-14 h-14 mx-auto rounded-full bg-cream-dark/70 flex items-center justify-center text-2xl">▱</div><h4 class="font-serif font-bold text-base">Sua sacola está vazia</h4><p class="text-xs sm:text-sm max-w-xs mx-auto">Explore as peças do ateliê e adicione seus favoritos.</p></div>`;}
function toggleCart(){document.getElementById('cartDrawer')?.classList.toggle('hidden');}function checkoutDemo(){if(!cart.length){showToast('Adicione um produto antes de finalizar.');return;}showToast('Carrinho funcionando! Checkout real será conectado na próxima etapa.');}
let toastTimeout;function showToast(msg){const t=document.getElementById('toast'),m=document.getElementById('toastMessage');if(!t||!m)return;m.textContent=msg;t.classList.remove('translate-y-24','opacity-0');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>t.classList.add('translate-y-24','opacity-0'),3200);}
document.addEventListener('DOMContentLoaded',()=>{renderProducts();renderCart();loadSupabaseProducts();const input=document.getElementById('searchInput');if(input)input.addEventListener('input',renderProducts);});
