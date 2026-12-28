
export default async function handler(req, res) {
  // Somente POST
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Método não permitido."
    });
  }

  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      console.error("Variáveis Supabase não configuradas.");

      return res.status(500).json({
        error: "Servidor não configurado corretamente."
      });
    }

    const {
      customer_name,
      customer_email,
      customer_phone,
      customer_zipcode,
      customer_address,
      customer_number,
      customer_complement,
      customer_city,
      customer_state,
      notes,
      items
    } = req.body || {};

    // Validação básica dos dados do cliente
    if (
      !customer_name ||
      !customer_email ||
      !customer_phone ||
      !customer_zipcode ||
      !customer_address ||
      !customer_number ||
      !customer_city ||
      !customer_state
    ) {
      return res.status(400).json({
        error: "Preencha todos os dados obrigatórios."
      });
    }

    if (
      typeof customer_name !== "string" ||
      typeof customer_email !== "string" ||
      typeof customer_phone !== "string"
    ) {
      return res.status(400).json({
        error: "Dados do cliente inválidos."
      });
    }

    const email = customer_email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        error: "Informe um e-mail válido."
      });
    }

    // Validação dos produtos
    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 50
    ) {
      return res.status(400).json({
        error: "Carrinho inválido."
      });
    }

    const normalizedItems = [];

    for (const item of items) {
      const id = Number(item.id);
      const quantity = Number(item.quantity);

      if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > 100
      ) {
        return res.status(400).json({
          error: "Produto ou quantidade inválida."
        });
      }

      const existing = normalizedItems.find(
        product => product.id === id
      );

      if (existing) {
        existing.quantity += quantity;
      } else {
        normalizedItems.push({
          id,
          quantity
        });
      }
    }

    const headers = {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json"
    };

    // Consulta os produtos diretamente no Supabase
    const productIds = normalizedItems
      .map(item => item.id)
      .join(",");

    const productResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/products?id=in.(${productIds})&active=eq.true&select=id,name,price,stock`,
      {
        method: "GET",
        headers
      }
    );

    if (!productResponse.ok) {
      console.error(
        "Erro consultando produtos:",
        await productResponse.text()
      );

      return res.status(500).json({
        error: "Não foi possível consultar os produtos."
      });
    }

    const products = await productResponse.json();

    // Confirma que todos os produtos existem e estão ativos
    if (products.length !== normalizedItems.length) {
      return res.status(400).json({
        error: "Um ou mais produtos não estão disponíveis."
      });
    }

    let total = 0;
    const orderItems = [];

    for (const item of normalizedItems) {
      const product = products.find(
        p => Number(p.id) === item.id
      );

      if (!product) {
        return res.status(400).json({
          error: "Produto não encontrado."
        });
      }

      if (Number(product.stock) < item.quantity) {
        return res.status(400).json({
          error: `Estoque insuficiente para ${product.name}.`
        });
      }

      const price = Number(product.price);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(500).json({
          error: "Preço inválido no catálogo."
        });
      }

      total += price * item.quantity;

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        unit_price: price
      });
    }

    total = Number(total.toFixed(2));

    // Registra o pedido
    const orderResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/orders`,
      {
        method: "POST",
        headers: {
          ...headers,
          Prefer: "return=representation"
        },
        body: JSON.stringify({
          customer_name: customer_name.trim(),
          customer_email: email,
          customer_phone: customer_phone.trim(),
          customer_zipcode: customer_zipcode.trim(),
          customer_address: customer_address.trim(),
          customer_number: customer_number.trim(),
          customer_complement:
            customer_complement?.trim() || null,
          customer_city: customer_city.trim(),
          customer_state: customer_state.trim(),
          notes: notes?.trim() || null,
          total,
          status: "pending",
          payment_method: "mercado_pago",
          payment_status: "pending",
          shipping_cost: 0
        })
      }
    );

    if (!orderResponse.ok) {
      console.error(
        "Erro criando pedido:",
        await orderResponse.text()
      );

      return res.status(500).json({
        error: "Não foi possível registrar o pedido."
      });
    }

    const createdOrders = await orderResponse.json();
    const order = createdOrders[0];

    if (!order?.id) {
      return res.status(500).json({
        error: "Pedido criado, mas não foi possível obter o número."
      });
    }

    // Registra os produtos vinculados ao pedido
    const itemsWithOrderId = orderItems.map(item => ({
      ...item,
      order_id: order.id
    }));

    const itemsResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/order_items`,
      {
        method: "POST",
        headers: {
          ...headers,
          Prefer: "return=minimal"
        },
        body: JSON.stringify(itemsWithOrderId)
      }
    );

    if (!itemsResponse.ok) {
      console.error(
        "Erro registrando itens:",
        await itemsResponse.text()
      );

      return res.status(500).json({
        error: "Pedido registrado, mas houve erro ao salvar seus itens.",
        order_id: order.id
      });
    }

    return res.status(201).json({
      success: true,
      order_id: order.id,
      total,
      message: "Pedido registrado com sucesso."
    });

  } catch (error) {
    console.error("Erro no checkout:", error);

    return res.status(500).json({
      error: "Erro interno ao processar o pedido."
    });
  }
}
