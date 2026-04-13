export type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  defaultIngredients?: string[];
};

export const MENU: MenuItem[] = [
  // PIZZAS SALGADAS - TAMANHO ÚNICO (serve 4-6 fatias)
  {
    id: "pizza-margherita",
    name: "Margherita",
    category: "Pizzas",
    price: 4500,
    description: "Molho de tomate, mussarela, manjericão fresco",
    defaultIngredients: ["molho de tomate", "mussarela", "manjericão fresco", "azeite"],
  },
  {
    id: "pizza-calabresa",
    name: "Calabresa",
    category: "Pizzas",
    price: 4800,
    description: "Molho de tomate, mussarela, calabresa fatiada, cebola",
    defaultIngredients: ["molho de tomate", "mussarela", "calabresa fatiada", "cebola", "azeitona"],
  },
  {
    id: "pizza-frango-catupiry",
    name: "Frango com Catupiry",
    category: "Pizzas",
    price: 5200,
    description: "Molho de tomate, mussarela, frango desfiado, catupiry",
    defaultIngredients: ["molho de tomate", "mussarela", "frango desfiado temperado", "catupiry"],
  },
  {
    id: "pizza-4-queijos",
    name: "Quatro Queijos",
    category: "Pizzas",
    price: 5500,
    description: "Molho de tomate, mussarela, parmesão, provolone, catupiry",
    defaultIngredients: ["molho de tomate", "mussarela", "parmesão ralado", "provolone", "catupiry"],
  },
  {
    id: "pizza-portuguesa",
    name: "Portuguesa",
    category: "Pizzas",
    price: 5000,
    description: "Molho de tomate, mussarela, presunto, ovo cozido, cebola, pimentão, azeitona",
    defaultIngredients: ["molho de tomate", "mussarela", "presunto fatiado", "ovo cozido", "cebola", "pimentão verde", "azeitona"],
  },
  {
    id: "pizza-pepperoni",
    name: "Pepperoni",
    category: "Pizzas",
    price: 5200,
    description: "Molho de tomate, mussarela, pepperoni fatiado",
    defaultIngredients: ["molho de tomate", "mussarela", "pepperoni fatiado"],
  },
  {
    id: "pizza-bacon",
    name: "Bacon",
    category: "Pizzas",
    price: 5000,
    description: "Molho de tomate, mussarela, bacon crocante, cebola caramelizada",
    defaultIngredients: ["molho de tomate", "mussarela", "bacon crocante", "cebola caramelizada"],
  },
  {
    id: "pizza-mista",
    name: "Mista",
    category: "Pizzas",
    price: 4900,
    description: "Molho de tomate, mussarela, calabresa, presunto",
    defaultIngredients: ["molho de tomate", "mussarela", "calabresa", "presunto"],
  },
  {
    id: "pizza-napolitana",
    name: "Napolitana",
    category: "Pizzas",
    price: 4700,
    description: "Molho de tomate, mussarela, tomate fatiado, alho, orégano",
    defaultIngredients: ["molho de tomate", "mussarela", "tomate fatiado", "alho laminado", "orégano", "azeite"],
  },
  {
    id: "pizza-rucula-parmesao",
    name: "Rúcula com Parmesão",
    category: "Pizzas",
    price: 5600,
    description: "Molho de tomate, mussarela, rúcula fresca, parmesão em lascas, tomate seco",
    defaultIngredients: ["molho de tomate", "mussarela", "rúcula fresca", "parmesão em lascas", "tomate seco", "azeite"],
  },
  {
    id: "pizza-frango-cheddar",
    name: "Frango com Cheddar",
    category: "Pizzas",
    price: 5300,
    description: "Molho de tomate, mussarela, frango desfiado, cheddar, milho",
    defaultIngredients: ["molho de tomate", "mussarela", "frango desfiado", "cheddar derretido", "milho"],
  },
  {
    id: "pizza-camarao",
    name: "Camarão",
    category: "Pizzas",
    price: 6500,
    description: "Molho de tomate, mussarela, camarão temperado, catupiry, molho rosa",
    defaultIngredients: ["molho de tomate", "mussarela", "camarão temperado", "catupiry", "molho rosa"],
  },
  {
    id: "pizza-atum",
    name: "Atum",
    category: "Pizzas",
    price: 5000,
    description: "Molho de tomate, mussarela, atum, cebola, azeitona",
    defaultIngredients: ["molho de tomate", "mussarela", "atum sólido", "cebola", "azeitona", "orégano"],
  },
  {
    id: "pizza-vegetariana",
    name: "Vegetariana",
    category: "Pizzas",
    price: 4900,
    description: "Molho de tomate, mussarela, pimentão, cogumelo, brócolis, cebola, azeitona",
    defaultIngredients: ["molho de tomate", "mussarela", "pimentão colorido", "cogumelo fatiado", "brócolis", "cebola", "azeitona"],
  },
  {
    id: "pizza-brasileira",
    name: "Brasileira",
    category: "Pizzas",
    price: 5100,
    description: "Molho de tomate, mussarela, milho, ervilha, ovo cozido, presunto, palmito",
    defaultIngredients: ["molho de tomate", "mussarela", "milho", "ervilha", "ovo cozido fatiado", "presunto", "palmito fatiado"],
  },
  {
    id: "pizza-carne-seca",
    name: "Carne Seca com Catupiry",
    category: "Pizzas",
    price: 6000,
    description: "Molho de tomate, mussarela, carne seca desfiada, catupiry, cebola",
    defaultIngredients: ["molho de tomate", "mussarela", "carne seca desfiada", "catupiry", "cebola caramelizada"],
  },
  {
    id: "pizza-strogonoff-frango",
    name: "Strogonoff de Frango",
    category: "Pizzas",
    price: 5400,
    description: "Molho de tomate, mussarela, strogonoff de frango, batata palha",
    defaultIngredients: ["molho de tomate", "mussarela", "strogonoff de frango", "batata palha", "molho creme"],
  },
  {
    id: "pizza-espinafre-ricota",
    name: "Espinafre com Ricota",
    category: "Pizzas",
    price: 5200,
    description: "Molho de tomate, mussarela, espinafre refogado, ricota",
    defaultIngredients: ["molho de tomate", "mussarela", "espinafre refogado", "ricota temperada", "alho"],
  },
  {
    id: "pizza-alho-oleo-mussarela",
    name: "Alho e Óleo",
    category: "Pizzas",
    price: 4600,
    description: "Azeite, alho, mussarela, orégano, sem molho de tomate",
    defaultIngredients: ["azeite de oliva", "alho fatiado", "mussarela", "orégano"],
  },
  {
    id: "pizza-dois-sabores",
    name: "Pizza Dois Sabores",
    category: "Pizzas",
    price: 5500,
    description: "Escolha 2 sabores para dividir na mesma pizza",
    defaultIngredients: [],
  },

  // PIZZAS DOCES
  {
    id: "pizza-chocolate",
    name: "Chocolate",
    category: "Pizzas Doces",
    price: 4500,
    description: "Chocolate ao leite, granulado, banana",
    defaultIngredients: ["chocolate ao leite derretido", "granulado", "banana fatiada"],
  },
  {
    id: "pizza-romeu-julieta",
    name: "Romeu e Julieta",
    category: "Pizzas Doces",
    price: 4300,
    description: "Goiabada cremosa, mussarela",
    defaultIngredients: ["goiabada cremosa", "mussarela"],
  },
  {
    id: "pizza-prestigio",
    name: "Prestígio",
    category: "Pizzas Doces",
    price: 4700,
    description: "Chocolate ao leite, coco ralado",
    defaultIngredients: ["chocolate ao leite", "coco ralado", "leite condensado"],
  },
  {
    id: "pizza-doce-leite-banana",
    name: "Doce de Leite com Banana",
    category: "Pizzas Doces",
    price: 4500,
    description: "Doce de leite, banana, canela",
    defaultIngredients: ["doce de leite", "banana fatiada", "canela em pó"],
  },
  {
    id: "pizza-morango-chocolate",
    name: "Morango com Chocolate",
    category: "Pizzas Doces",
    price: 4900,
    description: "Chocolate branco, morangos frescos, granulado",
    defaultIngredients: ["chocolate branco derretido", "morangos frescos fatiados", "granulado"],
  },

  // PORÇÕES
  {
    id: "porcao-fritas-p",
    name: "Batata Frita Pequena",
    category: "Porções",
    price: 1500,
    description: "Batata frita crocante temperada",
    defaultIngredients: ["batata", "sal", "tempero especial"],
  },
  {
    id: "porcao-fritas-m",
    name: "Batata Frita Média",
    category: "Porções",
    price: 2200,
    description: "Batata frita crocante temperada",
    defaultIngredients: ["batata", "sal", "tempero especial"],
  },
  {
    id: "porcao-fritas-g",
    name: "Batata Frita Grande",
    category: "Porções",
    price: 3000,
    description: "Batata frita crocante temperada",
    defaultIngredients: ["batata", "sal", "tempero especial"],
  },
  {
    id: "porcao-fritas-cheddar",
    name: "Batata Frita com Cheddar e Bacon",
    category: "Porções",
    price: 3500,
    description: "Batata frita com cheddar derretido e bacon",
    defaultIngredients: ["batata frita", "cheddar derretido", "bacon crocante"],
  },
  {
    id: "porcao-onion-rings",
    name: "Onion Rings",
    category: "Porções",
    price: 2500,
    description: "Anéis de cebola empanados e fritos",
    defaultIngredients: ["cebola", "farinha temperada", "ovo"],
  },
  {
    id: "porcao-nuggets",
    name: "Nuggets (10 unidades)",
    category: "Porções",
    price: 2000,
    description: "Nuggets de frango crocante",
    defaultIngredients: ["frango", "farinha temperada"],
  },
  {
    id: "porcao-isca-frango",
    name: "Isca de Frango",
    category: "Porções",
    price: 2800,
    description: "Iscas de frango empanadas crocantes",
    defaultIngredients: ["frango em tiras", "farinha temperada", "especiarias"],
  },
  {
    id: "porcao-calabresa-acebolada",
    name: "Calabresa Acebolada",
    category: "Porções",
    price: 3200,
    description: "Calabresa grelhada com cebola e pimentão",
    defaultIngredients: ["calabresa", "cebola", "pimentão", "azeite"],
  },

  // BEBIDAS
  {
    id: "bebida-coca-350ml",
    name: "Coca-Cola 350ml",
    category: "Bebidas",
    price: 600,
    description: "Gelada",
  },
  {
    id: "bebida-coca-lata",
    name: "Coca-Cola Lata",
    category: "Bebidas",
    price: 500,
    description: "Lata 350ml gelada",
  },
  {
    id: "bebida-coca-2l",
    name: "Coca-Cola 2 Litros",
    category: "Bebidas",
    price: 1200,
    description: "Garrafa 2 litros",
  },
  {
    id: "bebida-guarana-350",
    name: "Guaraná Antarctica 350ml",
    category: "Bebidas",
    price: 500,
    description: "Gelado",
  },
  {
    id: "bebida-guarana-2l",
    name: "Guaraná Antarctica 2 Litros",
    category: "Bebidas",
    price: 1100,
    description: "Garrafa 2 litros",
  },
  {
    id: "bebida-fanta-laranja",
    name: "Fanta Laranja 350ml",
    category: "Bebidas",
    price: 500,
    description: "Gelada",
  },
  {
    id: "bebida-sprite",
    name: "Sprite 350ml",
    category: "Bebidas",
    price: 500,
    description: "Gelado",
  },
  {
    id: "bebida-agua",
    name: "Água Mineral 500ml",
    category: "Bebidas",
    price: 300,
    description: "Sem gás",
  },
  {
    id: "bebida-agua-gas",
    name: "Água com Gás 500ml",
    category: "Bebidas",
    price: 400,
    description: "Com gás",
  },
  {
    id: "bebida-suco-laranja",
    name: "Suco de Laranja Natural",
    category: "Bebidas",
    price: 900,
    description: "Espremido na hora",
  },
  {
    id: "bebida-suco-limao",
    name: "Suco de Limão",
    category: "Bebidas",
    price: 800,
    description: "Com ou sem açúcar",
  },
  {
    id: "bebida-suco-maracuja",
    name: "Suco de Maracujá",
    category: "Bebidas",
    price: 800,
    description: "Com ou sem açúcar",
  },

  // SOBREMESAS
  {
    id: "sobremesa-pudim",
    name: "Pudim de Leite",
    category: "Sobremesas",
    price: 900,
    description: "Pudim de leite condensado com calda de caramelo",
  },
  {
    id: "sobremesa-brownie",
    name: "Brownie com Sorvete",
    category: "Sobremesas",
    price: 1400,
    description: "Brownie quente com sorvete de baunilha",
  },
  {
    id: "sobremesa-sorvete-chocolate",
    name: "Sorvete de Chocolate",
    category: "Sobremesas",
    price: 800,
    description: "Casquinha dupla",
  },
  {
    id: "sobremesa-sorvete-morango",
    name: "Sorvete de Morango",
    category: "Sobremesas",
    price: 800,
    description: "Casquinha dupla",
  },
  {
    id: "sobremesa-tiramissu",
    name: "Tiramisù",
    category: "Sobremesas",
    price: 1600,
    description: "Sobremesa italiana clássica com mascarpone e café",
  },
  {
    id: "sobremesa-panna-cotta",
    name: "Panna Cotta",
    category: "Sobremesas",
    price: 1400,
    description: "Panna cotta com calda de frutas vermelhas",
  },
];

export function getMenuText(): string {
  const categories = [...new Set(MENU.map(i => i.category))];
  let text = "CARDÁPIO:\n";
  for (const cat of categories) {
    text += `\n== ${cat} ==\n`;
    const items = MENU.filter(i => i.category === cat);
    for (const item of items) {
      const price = (item.price / 100).toFixed(2).replace(".", ",");
      const ingredients = item.defaultIngredients && item.defaultIngredients.length > 0
        ? ` [Ingredientes: ${item.defaultIngredients.join(", ")}]`
        : "";
      text += `- ${item.name}: R$ ${price}${ingredients}\n`;
    }
  }
  return text;
}

export function getMenuJson(): object {
  const categories = [...new Set(MENU.map(i => i.category))];
  const result: Record<string, Array<{ id: string; name: string; price: number; description: string; defaultIngredients?: string[] }>> = {};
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
