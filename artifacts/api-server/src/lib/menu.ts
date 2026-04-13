export type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  defaultIngredients?: string[];
};

export const MENU: MenuItem[] = [
  // LANCHES
  { id: "x-burguer", name: "X-Burguer", category: "Lanches", price: 2000, description: "Hamburguer, queijo, alface, tomate, maionese", defaultIngredients: ["hamburguer", "queijo", "alface", "tomate", "maionese", "cebola", "pão"] },
  { id: "x-bacon", name: "X-Bacon", category: "Lanches", price: 2500, description: "Hamburguer, bacon, queijo, alface, tomate, maionese", defaultIngredients: ["hamburguer", "bacon", "queijo", "alface", "tomate", "maionese", "cebola", "pão"] },
  { id: "x-tudo", name: "X-Tudo", category: "Lanches", price: 3000, description: "Hamburguer duplo, bacon, ovo, queijo, alface, tomate, maionese, cebola", defaultIngredients: ["hamburguer duplo", "bacon", "ovo", "queijo", "alface", "tomate", "maionese", "cebola", "pão"] },
  { id: "x-salada", name: "X-Salada", category: "Lanches", price: 1800, description: "Hamburguer, queijo, alface, tomate, maionese", defaultIngredients: ["hamburguer", "queijo", "alface", "tomate", "maionese", "pão"] },
  { id: "x-egg", name: "X-Egg", category: "Lanches", price: 2200, description: "Hamburguer, ovo, queijo, alface, tomate, maionese", defaultIngredients: ["hamburguer", "ovo", "queijo", "alface", "tomate", "maionese", "cebola", "pão"] },
  { id: "x-frango", name: "X-Frango", category: "Lanches", price: 2200, description: "Frango grelhado, queijo, alface, tomate, maionese", defaultIngredients: ["frango grelhado", "queijo", "alface", "tomate", "maionese", "cebola", "pão"] },
  { id: "x-frango-bacon", name: "X-Frango Bacon", category: "Lanches", price: 2700, description: "Frango grelhado, bacon, queijo, alface, tomate, maionese", defaultIngredients: ["frango grelhado", "bacon", "queijo", "alface", "tomate", "maionese", "cebola", "pão"] },
  { id: "x-catupiry", name: "X-Catupiry", category: "Lanches", price: 2800, description: "Hamburguer, catupiry, alface, tomate, maionese", defaultIngredients: ["hamburguer", "catupiry", "alface", "tomate", "maionese", "cebola", "pão"] },
  { id: "x-cheddar", name: "X-Cheddar", category: "Lanches", price: 2600, description: "Hamburguer, cheddar, bacon, alface, tomate, maionese", defaultIngredients: ["hamburguer", "cheddar", "bacon", "alface", "tomate", "maionese", "cebola", "pão"] },
  { id: "x-especial", name: "X-Especial", category: "Lanches", price: 3500, description: "Hamburguer triplo, bacon, ovo, queijo, cheddar, alface, tomate, maionese", defaultIngredients: ["hamburguer triplo", "bacon", "ovo", "queijo", "cheddar", "alface", "tomate", "maionese", "cebola", "pão"] },

  // PIZZAS
  { id: "pizza-margherita", name: "Pizza Margherita", category: "Pizzas", price: 4500, description: "Molho de tomate, mussarela, manjericão", defaultIngredients: ["molho de tomate", "mussarela", "manjericão"] },
  { id: "pizza-calabresa", name: "Pizza Calabresa", category: "Pizzas", price: 4800, description: "Molho de tomate, mussarela, calabresa, cebola", defaultIngredients: ["molho de tomate", "mussarela", "calabresa", "cebola"] },
  { id: "pizza-frango-catupiry", name: "Pizza Frango com Catupiry", category: "Pizzas", price: 5200, description: "Molho de tomate, mussarela, frango, catupiry", defaultIngredients: ["molho de tomate", "mussarela", "frango desfiado", "catupiry"] },
  { id: "pizza-4-queijos", name: "Pizza 4 Queijos", category: "Pizzas", price: 5500, description: "Molho de tomate, mussarela, parmesão, provolone, catupiry", defaultIngredients: ["molho de tomate", "mussarela", "parmesão", "provolone", "catupiry"] },
  { id: "pizza-portuguesa", name: "Pizza Portuguesa", category: "Pizzas", price: 5000, description: "Molho de tomate, mussarela, presunto, ovo, cebola, pimentão, azeitona", defaultIngredients: ["molho de tomate", "mussarela", "presunto", "ovo", "cebola", "pimentão", "azeitona"] },
  { id: "pizza-pepperoni", name: "Pizza Pepperoni", category: "Pizzas", price: 5200, description: "Molho de tomate, mussarela, pepperoni", defaultIngredients: ["molho de tomate", "mussarela", "pepperoni"] },
  { id: "pizza-bacon", name: "Pizza Bacon", category: "Pizzas", price: 5000, description: "Molho de tomate, mussarela, bacon, cebola", defaultIngredients: ["molho de tomate", "mussarela", "bacon", "cebola"] },

  // MASSAS
  { id: "espaguete-bolonhesa", name: "Espaguete à Bolonhesa", category: "Massas", price: 3500, description: "Espaguete com molho bolonhesa", defaultIngredients: ["espaguete", "molho bolonhesa", "queijo parmesão"] },
  { id: "espaguete-alho-oleo", name: "Espaguete Alho e Óleo", category: "Massas", price: 2800, description: "Espaguete com alho e azeite", defaultIngredients: ["espaguete", "alho", "azeite", "sal", "pimenta"] },
  { id: "lasanha-bolonhesa", name: "Lasanha Bolonhesa", category: "Massas", price: 4200, description: "Lasanha com molho bolonhesa e molho branco", defaultIngredients: ["massa de lasanha", "molho bolonhesa", "molho branco", "queijo parmesão"] },

  // BEBIDAS
  { id: "coca-cola-350", name: "Coca-Cola 350ml", category: "Bebidas", price: 600, description: "Refrigerante gelado" },
  { id: "coca-cola-lata", name: "Coca-Cola Lata 350ml", category: "Bebidas", price: 500, description: "Refrigerante em lata" },
  { id: "guarana-350", name: "Guaraná 350ml", category: "Bebidas", price: 500, description: "Refrigerante gelado" },
  { id: "agua-500", name: "Água 500ml", category: "Bebidas", price: 300, description: "Água mineral sem gás" },
  { id: "agua-com-gas", name: "Água com Gás 500ml", category: "Bebidas", price: 400, description: "Água mineral com gás" },
  { id: "suco-laranja", name: "Suco de Laranja Natural", category: "Bebidas", price: 800, description: "Suco de laranja espremido na hora" },
  { id: "suco-limao", name: "Suco de Limão", category: "Bebidas", price: 700, description: "Suco de limão" },

  // PORÇÕES
  { id: "fritas-p", name: "Batata Frita Pequena", category: "Porções", price: 1500, description: "Porção de batata frita crocante" },
  { id: "fritas-m", name: "Batata Frita Média", category: "Porções", price: 2200, description: "Porção de batata frita crocante" },
  { id: "fritas-g", name: "Batata Frita Grande", category: "Porções", price: 3000, description: "Porção de batata frita crocante" },
  { id: "onion-rings", name: "Onion Rings", category: "Porções", price: 2500, description: "Anéis de cebola empanados" },
  { id: "nuggets", name: "Nuggets 10 unidades", category: "Porções", price: 2000, description: "Nuggets de frango" },
  { id: "isca-frango", name: "Isca de Frango", category: "Porções", price: 2800, description: "Iscas de frango empanadas" },

  // SOBREMESAS
  { id: "pudim", name: "Pudim de Leite", category: "Sobremesas", price: 900, description: "Pudim de leite condensado" },
  { id: "sorvete-chocolate", name: "Sorvete de Chocolate", category: "Sobremesas", price: 800, description: "Sorvete cremoso de chocolate" },
  { id: "sorvete-morango", name: "Sorvete de Morango", category: "Sobremesas", price: 800, description: "Sorvete cremoso de morango" },
  { id: "brownie", name: "Brownie com Sorvete", category: "Sobremesas", price: 1400, description: "Brownie quente com sorvete de baunilha" },
];

export function getMenuText(): string {
  const categories = [...new Set(MENU.map(i => i.category))];
  let text = "CARDÁPIO:\n";
  for (const cat of categories) {
    text += `\n== ${cat} ==\n`;
    const items = MENU.filter(i => i.category === cat);
    for (const item of items) {
      const price = (item.price / 100).toFixed(2).replace(".", ",");
      text += `- ${item.name}: R$ ${price}\n`;
    }
  }
  return text;
}

export function findMenuItemsByText(text: string): MenuItem[] {
  const lower = text.toLowerCase();
  return MENU.filter(item =>
    item.name.toLowerCase().includes(lower) ||
    item.id.includes(lower)
  );
}

export function getMenuJson(): object {
  const categories = [...new Set(MENU.map(i => i.category))];
  const result: Record<string, Array<{id: string; name: string; price: number; description: string; defaultIngredients?: string[]}>> = {};
  for (const cat of categories) {
    result[cat] = MENU.filter(i => i.category === cat).map(i => ({
      id: i.id,
      name: i.name,
      price: i.price,
      description: i.description,
      defaultIngredients: i.defaultIngredients,
    }));
  }
  return result;
}
