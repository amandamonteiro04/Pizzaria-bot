export type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  defaultIngredients?: string[];
  /** Quando true, as modificações definem a identidade do item — nunca mesclar com outro item de mesmo nome */
  identityMods?: boolean;
};

export const MENU: MenuItem[] = [
  // PIZZAS SALGADAS
  { id: "pizza-abobrinha", name: "Abobrinha", category: "Pizzas Salgadas", price: 6900, description: "Abobrinha, alho poró, mussarela salpicada com parmesão.", defaultIngredients: ["abobrinha", "alho poró", "mussarela", "parmesão"] },
  { id: "pizza-alho-oleo-1", name: "Alho e Óleo 1", category: "Pizzas Salgadas", price: 6500, description: "Mussarela coberta com alho frito.", defaultIngredients: ["mussarela", "alho frito"] },
  { id: "pizza-alho-oleo-2", name: "Alho e Óleo 2", category: "Pizzas Salgadas", price: 6700, description: "Catupiry original coberto com alho frito.", defaultIngredients: ["catupiry original", "alho frito"] },
  { id: "pizza-aliche", name: "Aliche", category: "Pizzas Salgadas", price: 8200, description: "Aliche, bacon e molho de tomate.", defaultIngredients: ["aliche", "bacon", "molho de tomate"] },
  { id: "pizza-atum-1", name: "Atum 1", category: "Pizzas Salgadas", price: 6900, description: "Atum sólido coberto com cebolas.", defaultIngredients: ["atum sólido", "cebola"] },
  { id: "pizza-atum-2", name: "Atum 2", category: "Pizzas Salgadas", price: 7050, description: "Atum sólido, ervilha, ovos e parmesão.", defaultIngredients: ["atum sólido", "ervilha", "ovos", "parmesão"] },
  { id: "pizza-atum-3", name: "Atum 3", category: "Pizzas Salgadas", price: 7050, description: "Atum sólido coberto com Catupiry original.", defaultIngredients: ["atum sólido", "catupiry original"] },
  { id: "pizza-atum-4", name: "Atum 4", category: "Pizzas Salgadas", price: 7050, description: "Atum sólido coberto com mussarela.", defaultIngredients: ["atum sólido", "mussarela"] },
  { id: "pizza-bacalhau-1", name: "Bacalhau 1", category: "Pizzas Salgadas", price: 12200, description: "Bacalhau desfiado coberto com cebola.", defaultIngredients: ["bacalhau desfiado", "cebola"] },
  { id: "pizza-bacalhau-2", name: "Bacalhau 2", category: "Pizzas Salgadas", price: 12200, description: "Bacalhau desfiado coberto com mussarela.", defaultIngredients: ["bacalhau desfiado", "mussarela"] },
  { id: "pizza-bacalhau-3", name: "Bacalhau 3", category: "Pizzas Salgadas", price: 12200, description: "Bacalhau desfiado coberto com Catupiry original.", defaultIngredients: ["bacalhau desfiado", "catupiry original"] },
  { id: "pizza-bacalhoada", name: "Bacalhoada", category: "Pizzas Salgadas", price: 12200, description: "Bacalhau desfiado, pimentões, cebola coberta com Catupiry original.", defaultIngredients: ["bacalhau desfiado", "pimentões", "cebola", "catupiry original"] },
  { id: "pizza-bacon", name: "Bacon", category: "Pizzas Salgadas", price: 6800, description: "Mussarela coberta com bacon.", defaultIngredients: ["mussarela", "bacon"] },
  { id: "pizza-baiana-1", name: "Baiana 1", category: "Pizzas Salgadas", price: 6700, description: "Calabresa moída coberta com mussarela.", defaultIngredients: ["calabresa moída", "mussarela"] },
  { id: "pizza-baiana-2", name: "Baiana 2", category: "Pizzas Salgadas", price: 6900, description: "Calabresa moída coberta com Catupiry original.", defaultIngredients: ["calabresa moída", "catupiry original"] },
  { id: "pizza-baianinha", name: "Baianinha", category: "Pizzas Salgadas", price: 6900, description: "Calabresa moída, pimenta, cebola e ovos.", defaultIngredients: ["calabresa moída", "pimenta", "cebola", "ovos"] },
  { id: "pizza-baianinha-mussarela", name: "Baianinha com Mussarela", category: "Pizzas Salgadas", price: 7500, description: "Calabresa moída, pimenta, cebola, ovos coberta com mussarela.", defaultIngredients: ["calabresa moída", "pimenta", "cebola", "ovos", "mussarela"] },
  { id: "pizza-batata-palha", name: "Batata Palha", category: "Pizzas Salgadas", price: 6800, description: "Mussarela ou Catupiry original coberta com batata palha.", defaultIngredients: ["mussarela ou catupiry original", "batata palha"] },
  { id: "pizza-batatosa", name: "Batatosa", category: "Pizzas Salgadas", price: 7100, description: "Batata frita coberta com mussarela e parmesão.", defaultIngredients: ["batata frita", "mussarela", "parmesão"] },
  { id: "pizza-berinjela-1", name: "Berinjela 1", category: "Pizzas Salgadas", price: 6900, description: "Berinjela à milanesa coberta com mussarela.", defaultIngredients: ["berinjela à milanesa", "mussarela"] },
  { id: "pizza-berinjela-2", name: "Berinjela 2", category: "Pizzas Salgadas", price: 7100, description: "Berinjela à milanesa coberta com Catupiry original.", defaultIngredients: ["berinjela à milanesa", "catupiry original"] },
  { id: "pizza-boka-loka", name: "Boka Loka", category: "Pizzas Salgadas", price: 7600, description: "Mussarela, presunto, ervilha, palmito, ovos e bacon.", defaultIngredients: ["mussarela", "presunto", "ervilha", "palmito", "ovos", "bacon"] },
  { id: "pizza-brasileira", name: "Brasileira", category: "Pizzas Salgadas", price: 12200, description: "Camarão, champignon, ervilha, cebola e Catupiry original.", defaultIngredients: ["camarão", "champignon", "ervilha", "cebola", "catupiry original"] },
  { id: "pizza-brocolis-1", name: "Brócolis 1", category: "Pizzas Salgadas", price: 6900, description: "Brócolis refogado coberto com mussarela.", defaultIngredients: ["brócolis refogado", "mussarela"] },
  { id: "pizza-brocolis-2", name: "Brócolis 2", category: "Pizzas Salgadas", price: 7100, description: "Brócolis refogado coberto com Catupiry original.", defaultIngredients: ["brócolis refogado", "catupiry original"] },
  { id: "pizza-caipira", name: "Caipira", category: "Pizzas Salgadas", price: 7100, description: "Frango desfiado, milho, parmesão e creme de milho.", defaultIngredients: ["frango desfiado", "milho", "parmesão", "creme de milho"] },
  { id: "pizza-calabresa-1", name: "Calabresa 1", category: "Pizzas Salgadas", price: 5850, description: "Calabresa fatiada coberta com cebola.", defaultIngredients: ["calabresa fatiada", "cebola"] },
  { id: "pizza-calabresa-2", name: "Calabresa 2", category: "Pizzas Salgadas", price: 6750, description: "Calabresa fatiada coberta com mussarela.", defaultIngredients: ["calabresa fatiada", "mussarela"] },
  { id: "pizza-calabresa-3", name: "Calabresa 3", category: "Pizzas Salgadas", price: 6700, description: "Calabresa fatiada, ervilha, ovos e parmesão.", defaultIngredients: ["calabresa fatiada", "ervilha", "ovos", "parmesão"] },
  { id: "pizza-calabresa-4", name: "Calabresa 4", category: "Pizzas Salgadas", price: 6700, description: "Calabresa fatiada coberta com Catupiry original.", defaultIngredients: ["calabresa fatiada", "catupiry original"] },
  { id: "pizza-camarao-1", name: "Camarão 1", category: "Pizzas Salgadas", price: 12200, description: "Camarão refogado coberto com cebola.", defaultIngredients: ["camarão refogado", "cebola"] },
  { id: "pizza-camarao-2", name: "Camarão 2", category: "Pizzas Salgadas", price: 12200, description: "Camarão refogado coberto com mussarela.", defaultIngredients: ["camarão refogado", "mussarela"] },
  { id: "pizza-camarao-3", name: "Camarão 3", category: "Pizzas Salgadas", price: 12200, description: "Camarão refogado coberto com Catupiry original.", defaultIngredients: ["camarão refogado", "catupiry original"] },
  { id: "pizza-carne-seca", name: "Carne Seca", category: "Pizzas Salgadas", price: 7700, description: "Carne seca desfiada coberta com mussarela.", defaultIngredients: ["carne seca desfiada", "mussarela"] },
  { id: "pizza-catupiry-1", name: "Catupiry 1", category: "Pizzas Salgadas", price: 6700, description: "Catupiry original com molho de tomate.", defaultIngredients: ["catupiry original", "molho de tomate"] },
  { id: "pizza-catupiry-2", name: "Catupiry 2", category: "Pizzas Salgadas", price: 7100, description: "Catupiry original com bacon.", defaultIngredients: ["catupiry original", "bacon"] },
  { id: "pizza-champignon", name: "Champignon", category: "Pizzas Salgadas", price: 6900, description: "Champignon coberto com mussarela.", defaultIngredients: ["champignon", "mussarela"] },
  { id: "pizza-dois-queijos", name: "Dois Queijos", category: "Pizzas Salgadas", price: 6900, description: "Mussarela e Catupiry Original.", defaultIngredients: ["mussarela", "catupiry original"] },
  { id: "pizza-escarola-1", name: "Escarola 1", category: "Pizzas Salgadas", price: 6800, description: "Escarola refogada coberta com mussarela e bacon.", defaultIngredients: ["escarola refogada", "mussarela", "bacon"] },
  { id: "pizza-escarola-2", name: "Escarola 2", category: "Pizzas Salgadas", price: 6900, description: "Escarola refogada coberta com Catupiry original e bacon.", defaultIngredients: ["escarola refogada", "catupiry original", "bacon"] },
  { id: "pizza-frango-1", name: "Frango 1", category: "Pizzas Salgadas", price: 6600, description: "Frango desfiado com cebola e ervilha.", defaultIngredients: ["frango desfiado", "cebola", "ervilha"] },
  { id: "pizza-frango-2", name: "Frango 2", category: "Pizzas Salgadas", price: 6900, description: "Frango desfiado coberto com Catupiry original.", defaultIngredients: ["frango desfiado", "catupiry original"] },
  { id: "pizza-frango-3", name: "Frango 3", category: "Pizzas Salgadas", price: 6900, description: "Frango desfiado coberto com mussarela.", defaultIngredients: ["frango desfiado", "mussarela"] },
  { id: "pizza-gorgonzola", name: "Gorgonzola", category: "Pizzas Salgadas", price: 7700, description: "Queijo tipo gorgonzola com molho de tomate.", defaultIngredients: ["gorgonzola", "molho de tomate"] },
  { id: "pizza-italiana", name: "Italiana", category: "Pizzas Salgadas", price: 7100, description: "Atum sólido, cebola, ovos e mussarela.", defaultIngredients: ["atum sólido", "cebola", "ovos", "mussarela"] },
  { id: "pizza-jardineira-1", name: "Jardineira 1", category: "Pizzas Salgadas", price: 7050, description: "Frango desfiado, milho e Catupiry original.", defaultIngredients: ["frango desfiado", "milho", "catupiry original"] },
  { id: "pizza-jardineira-2", name: "Jardineira 2", category: "Pizzas Salgadas", price: 7200, description: "Frango desfiado, cebola, bacon e parmesão.", defaultIngredients: ["frango desfiado", "cebola", "bacon", "parmesão"] },
  { id: "pizza-jardineira-3", name: "Jardineira 3", category: "Pizzas Salgadas", price: 7700, description: "Frango desfiado, cebola, bacon, parmesão coberto com Catupiry original.", defaultIngredients: ["frango desfiado", "cebola", "bacon", "parmesão", "catupiry original"] },
  { id: "pizza-lombo-1", name: "Lombo 1", category: "Pizzas Salgadas", price: 6550, description: "Lombo canadense com cebola.", defaultIngredients: ["lombo canadense", "cebola"] },
  { id: "pizza-lombo-2", name: "Lombo 2", category: "Pizzas Salgadas", price: 7000, description: "Lombo canadense coberto com mussarela.", defaultIngredients: ["lombo canadense", "mussarela"] },
  { id: "pizza-lombo-3", name: "Lombo 3", category: "Pizzas Salgadas", price: 7200, description: "Lombo canadense coberto com Catupiry original.", defaultIngredients: ["lombo canadense", "catupiry original"] },
  { id: "pizza-mama", name: "Mama", category: "Pizzas Salgadas", price: 7500, description: "Champignon, lombo, presunto, ervilha, palmito e Catupiry original.", defaultIngredients: ["champignon", "lombo", "presunto", "ervilha", "palmito", "catupiry original"] },
  { id: "pizza-margherita", name: "Margherita", category: "Pizzas Salgadas", price: 6750, description: "Mussarela, manjericão fresco, tomate salpicado com parmesão.", defaultIngredients: ["mussarela", "manjericão fresco", "tomate", "parmesão"] },
  { id: "pizza-marimaia", name: "Marimaia", category: "Pizzas Salgadas", price: 6750, description: "Escarola refogada, presunto e mussarela.", defaultIngredients: ["escarola refogada", "presunto", "mussarela"] },
  { id: "pizza-milho-1", name: "Milho 1", category: "Pizzas Salgadas", price: 6750, description: "Milho coberto com mussarela.", defaultIngredients: ["milho", "mussarela"] },
  { id: "pizza-milho-2", name: "Milho 2", category: "Pizzas Salgadas", price: 6850, description: "Milho coberto com Catupiry original.", defaultIngredients: ["milho", "catupiry original"] },
  { id: "pizza-moda-do-chefe", name: "Moda do Chefe", category: "Pizzas Salgadas", price: 7000, description: "Mussarela, calabresa e palmito.", defaultIngredients: ["mussarela", "calabresa", "palmito"] },
  { id: "pizza-mussarela", name: "Mussarela", category: "Pizzas Salgadas", price: 5850, description: "Mussarela com molho de tomate.", defaultIngredients: ["mussarela", "molho de tomate"] },
  { id: "pizza-napolitana", name: "Napolitana", category: "Pizzas Salgadas", price: 6750, description: "Mussarela, tomate e parmesão.", defaultIngredients: ["mussarela", "tomate", "parmesão"] },
  { id: "pizza-palmito-1", name: "Palmito 1", category: "Pizzas Salgadas", price: 6900, description: "Palmito coberto com mussarela.", defaultIngredients: ["palmito", "mussarela"] },
  { id: "pizza-palmito-2", name: "Palmito 2", category: "Pizzas Salgadas", price: 7100, description: "Palmito coberto com Catupiry original.", defaultIngredients: ["palmito", "catupiry original"] },
  { id: "pizza-peito-peru-1", name: "Peito de Peru 1", category: "Pizzas Salgadas", price: 7100, description: "Peito de peru light coberto com mussarela.", defaultIngredients: ["peito de peru light", "mussarela"] },
  { id: "pizza-peito-peru-2", name: "Peito de Peru 2", category: "Pizzas Salgadas", price: 7300, description: "Peito de peru light coberto com Catupiry original.", defaultIngredients: ["peito de peru light", "catupiry original"] },
  { id: "pizza-pepperoni-1", name: "Pepperoni 1", category: "Pizzas Salgadas", price: 7500, description: "Mussarela, tomate e pepperoni.", defaultIngredients: ["mussarela", "tomate", "pepperoni"] },
  { id: "pizza-pepperoni-2", name: "Pepperoni 2", category: "Pizzas Salgadas", price: 7500, description: "Mussarela, carne moída, pimentões e salpicado com rodelas de pepperoni.", defaultIngredients: ["mussarela", "carne moída", "pimentões", "pepperoni"] },
  { id: "pizza-piacenza", name: "Piacenza", category: "Pizzas Salgadas", price: 7300, description: "Mussarela, lombo canadense, calabresa e palmito.", defaultIngredients: ["mussarela", "lombo canadense", "calabresa", "palmito"] },
  { id: "pizza-pomodori", name: "Pomodori", category: "Pizzas Salgadas", price: 7500, description: "Mussarela, carne moída, tomate, parmesão e tomate seco.", defaultIngredients: ["mussarela", "carne moída", "tomate", "parmesão", "tomate seco"] },
  { id: "pizza-portuguesa-1", name: "Portuguesa 1", category: "Pizzas Salgadas", price: 7100, description: "Mussarela, presunto, cebola e ovos.", defaultIngredients: ["mussarela", "presunto", "cebola", "ovos"] },
  { id: "pizza-portuguesa-2", name: "Portuguesa 2", category: "Pizzas Salgadas", price: 7300, description: "Mussarela, presunto, ervilha, palmito e ovos.", defaultIngredients: ["mussarela", "presunto", "ervilha", "palmito", "ovos"] },
  { id: "pizza-portuguesa-3", name: "Portuguesa 3", category: "Pizzas Salgadas", price: 7300, description: "Presunto, cebola, bacon, ovos, salpicada com parmesão.", defaultIngredients: ["presunto", "cebola", "bacon", "ovos", "parmesão"] },
  { id: "pizza-predileta", name: "Predileta", category: "Pizzas Salgadas", price: 7400, description: "Brócolis, calabresa moída, cebola, Catupiry original e bacon.", defaultIngredients: ["brócolis", "calabresa moída", "cebola", "catupiry original", "bacon"] },
  { id: "pizza-presunto-1", name: "Presunto 1", category: "Pizzas Salgadas", price: 7300, description: "Presunto, ervilha, bacon, ovos, salpicado com parmesão.", defaultIngredients: ["presunto", "ervilha", "bacon", "ovos", "parmesão"] },
  { id: "pizza-presunto-2", name: "Presunto 2 (Bauru)", category: "Pizzas Salgadas", price: 6750, description: "Presunto, tomate coberto com mussarela.", defaultIngredients: ["presunto", "tomate", "mussarela"] },
  { id: "pizza-provolone", name: "Provolone", category: "Pizzas Salgadas", price: 8100, description: "Provolone com molho de tomate.", defaultIngredients: ["provolone", "molho de tomate"] },
  { id: "pizza-quatro-queijos", name: "Quatro Queijos", category: "Pizzas Salgadas", price: 7300, description: "Mussarela, Catupiry original, provolone e gorgonzola.", defaultIngredients: ["mussarela", "catupiry original", "provolone", "gorgonzola"] },
  { id: "pizza-romana", name: "Romana", category: "Pizzas Salgadas", price: 7850, description: "Mussarela, tomate, aliche, salpicada com parmesão.", defaultIngredients: ["mussarela", "tomate", "aliche", "parmesão"] },
  { id: "pizza-rucula-1", name: "Rúcula 1", category: "Pizzas Salgadas", price: 7100, description: "Mussarela, tomate seco e rúcula.", defaultIngredients: ["mussarela", "tomate seco", "rúcula"] },
  { id: "pizza-rucula-2", name: "Rúcula 2", category: "Pizzas Salgadas", price: 7400, description: "Catupiry original, tomate seco e rúcula.", defaultIngredients: ["catupiry original", "tomate seco", "rúcula"] },
  { id: "pizza-rucula-3", name: "Rúcula 3", category: "Pizzas Salgadas", price: 8100, description: "Mussarela de búfala, tomate seco e rúcula.", defaultIngredients: ["mussarela de búfala", "tomate seco", "rúcula"] },
  { id: "pizza-saborosa", name: "Saborosa", category: "Pizzas Salgadas", price: 6850, description: "Champignon coberta com Catupiry original.", defaultIngredients: ["champignon", "catupiry original"] },
  { id: "pizza-sardinha-1", name: "Sardinha 1", category: "Pizzas Salgadas", price: 6600, description: "Sardinha coberta com cebola.", defaultIngredients: ["sardinha", "cebola"] },
  { id: "pizza-sardinha-2", name: "Sardinha 2", category: "Pizzas Salgadas", price: 6700, description: "Sardinha coberta com mussarela.", defaultIngredients: ["sardinha", "mussarela"] },
  { id: "pizza-sardinha-3", name: "Sardinha 3", category: "Pizzas Salgadas", price: 6800, description: "Sardinha coberta com Catupiry original.", defaultIngredients: ["sardinha", "catupiry original"] },
  { id: "pizza-siciliana", name: "Siciliana", category: "Pizzas Salgadas", price: 7100, description: "Champignon, mussarela e bacon.", defaultIngredients: ["champignon", "mussarela", "bacon"] },
  { id: "pizza-strogonoff", name: "Strogonoff", category: "Pizzas Salgadas", price: 8000, description: "Strogonoff feito com filé mignon, champignon e batata palha.", defaultIngredients: ["filé mignon em strogonoff", "champignon", "batata palha"] },
  { id: "pizza-tres-peixes", name: "Três Peixes", category: "Pizzas Salgadas", price: 12200, description: "Camarão, atum e bacalhau.", defaultIngredients: ["camarão", "atum", "bacalhau"] },
  { id: "pizza-tres-queijos", name: "Três Queijos", category: "Pizzas Salgadas", price: 7100, description: "Mussarela, Catupiry original e provolone.", defaultIngredients: ["mussarela", "catupiry original", "provolone"] },
  { id: "pizza-tres-tercos", name: "Três Terços", category: "Pizzas Salgadas", price: 7700, description: "Três sabores à sua escolha (exceto camarão ou bacalhau).", defaultIngredients: [] },
  { id: "pizza-tropical", name: "Tropical", category: "Pizzas Salgadas", price: 7750, description: "Presunto, frutas e cobertura a gosto (mussarela ou Catupiry original).", defaultIngredients: ["presunto", "frutas", "mussarela ou catupiry original"] },
  { id: "pizza-vegetariana", name: "Vegetariana", category: "Pizzas Salgadas", price: 7650, description: "Brócolis, escarola, milho, palmito e mussarela de búfala.", defaultIngredients: ["brócolis", "escarola", "milho", "palmito", "mussarela de búfala"] },
  { id: "pizza-verdureira", name: "Verdureira", category: "Pizzas Salgadas", price: 7200, description: "Brócolis, berinjela à milanesa, escarola e bacon.", defaultIngredients: ["brócolis", "berinjela à milanesa", "escarola", "bacon"] },

  // PIZZAS DOCES
  { id: "pizza-banana", name: "Banana", category: "Pizzas Doces", price: 6400, description: "Banana, leite condensado, açúcar e canela.", defaultIngredients: ["banana", "leite condensado", "açúcar", "canela"] },
  { id: "pizza-banana-caramelizada", name: "Banana Caramelizada", category: "Pizzas Doces", price: 6900, description: "Banana flambada com chocolate branco.", defaultIngredients: ["banana flambada", "chocolate branco"] },
  { id: "pizza-beijinho", name: "Beijinho", category: "Pizzas Doces", price: 6700, description: "Creme beijinho, coco ralado e leite condensado.", defaultIngredients: ["creme beijinho", "coco ralado", "leite condensado"] },
  { id: "pizza-brigadeiro", name: "Brigadeiro", category: "Pizzas Doces", price: 6700, description: "Brigadeiro, morango picado e granulado.", defaultIngredients: ["brigadeiro", "morango picado", "granulado"] },
  { id: "pizza-bombom", name: "Bombom", category: "Pizzas Doces", price: 6900, description: "Chocolate, bombom (sonho de valsa) e creme de leite.", defaultIngredients: ["chocolate", "sonho de valsa", "creme de leite"] },
  { id: "pizza-mms", name: "M&M's", category: "Pizzas Doces", price: 6700, description: "Chocolate com M&M's (confete).", defaultIngredients: ["chocolate", "M&M's"] },
  { id: "pizza-mineirinha", name: "Mineirinha", category: "Pizzas Doces", price: 6700, description: "Queijo branco com doce de leite.", defaultIngredients: ["queijo branco", "doce de leite"] },
  { id: "pizza-prestigio-doce", name: "Prestígio", category: "Pizzas Doces", price: 6700, description: "Chocolate, coco ralado e leite condensado.", defaultIngredients: ["chocolate", "coco ralado", "leite condensado"] },
  { id: "pizza-romeu-julieta", name: "Romeu e Julieta", category: "Pizzas Doces", price: 6700, description: "Queijo branco e goiabada.", defaultIngredients: ["queijo branco", "goiabada"] },
  { id: "pizza-chocolate-leite", name: "Chocolate ao Leite", category: "Pizzas Doces", price: 7200, description: "Chocolate ao leite com morango fatiado.", defaultIngredients: ["chocolate ao leite", "morango fatiado"] },
  { id: "pizza-chocolate-avela", name: "Chocolate com Avelã", category: "Pizzas Doces", price: 7200, description: "Chocolate com avelã com morango fatiado ou confete.", defaultIngredients: ["chocolate com avelã", "morango fatiado ou confete"] },
  { id: "pizza-chocolate-duo", name: "Chocolate Duo", category: "Pizzas Doces", price: 8100, description: "Chocolate ao leite, chocolate branco e morangos picados.", defaultIngredients: ["chocolate ao leite", "chocolate branco", "morangos picados"] },

  // ESFIHAS
  { id: "esfiha-atum", name: "Esfiha de Atum", category: "Esfihas", price: 1100, description: "Atum sólido com cebola.", defaultIngredients: ["atum sólido", "cebola"] },
  { id: "esfiha-calabresa", name: "Esfiha de Calabresa", category: "Esfihas", price: 600, description: "Calabresa com cebola.", defaultIngredients: ["calabresa", "cebola"] },
  { id: "esfiha-carne", name: "Esfiha de Carne", category: "Esfihas", price: 600, description: "Carne moída e temperada.", defaultIngredients: ["carne moída temperada"] },
  { id: "esfiha-catupiry", name: "Esfiha de Catupiry", category: "Esfihas", price: 1100, description: "O verdadeiro Catupiry original.", defaultIngredients: ["catupiry original"] },
  { id: "esfiha-queijo", name: "Esfiha de Queijo", category: "Esfihas", price: 600, description: "Queijo tipo mussarela.", defaultIngredients: ["mussarela"] },
  { id: "esfiha-queijo-temperado", name: "Esfiha Queijo Temperado", category: "Esfihas", price: 1100, description: "Queijo branco e salsinha.", defaultIngredients: ["queijo branco", "salsinha"] },
  { id: "esfiha-especial-i", name: "Esfiha Especial I", category: "Esfihas", price: 1200, description: "2 ingredientes (exceto camarão, bacalhau, carne seca, pepperoni e aliche).", identityMods: true },
  { id: "esfiha-especial-ii", name: "Esfiha Especial II", category: "Esfihas", price: 1600, description: "2 a 4 ingredientes (incluindo camarão e bacalhau).", identityMods: true },
  { id: "esfiha-doce", name: "Esfiha Doce", category: "Esfihas", price: 1500, description: "Mesmos sabores das pizzas doces (brigadeiro, beijinho, banana, romeu e julieta, prestígio, mineirinha, M&M's, bombom, banana caramelizada)." },
  { id: "esfiha-chocolate-leite", name: "Esfiha Chocolate ao Leite", category: "Esfihas", price: 1700, description: "Chocolate ao leite com morango fatiado.", defaultIngredients: ["chocolate ao leite", "morango fatiado"] },
  { id: "esfiha-chocolate-avela", name: "Esfiha Chocolate com Avelã", category: "Esfihas", price: 1700, description: "Chocolate com avelã com morango fatiado ou confete.", defaultIngredients: ["chocolate com avelã", "morango ou confete"] },
  { id: "esfiha-pistache", name: "Esfiha de Pistache", category: "Esfihas", price: 1700, description: "Pistache." },

  // PORÇÕES
  { id: "porcao-frango-passarinho", name: "Frango à Passarinho", category: "Porções", price: 6700, description: "Salpicado no alho frito com 3 pães sírio e 1 maionese." },
  { id: "porcao-bolinho-bacalhau", name: "Bolinho de Bacalhau (unidade)", category: "Porções", price: 1150, description: "Unidade." },
  { id: "porcao-kibe", name: "Kibe (unidade)", category: "Porções", price: 1100, description: "Unidade." },
  { id: "porcao-batata-frita", name: "Batata Frita ou Polenta Frita", category: "Porções", price: 3100, description: "Porção." },
  { id: "porcao-batata-supreme", name: "Batata Supreme", category: "Porções", price: 4000, description: "Batata frita, bacon e cheddar ou mussarela.", defaultIngredients: ["batata frita", "bacon", "cheddar ou mussarela"] },
  { id: "porcao-casquinha-siri", name: "Casquinha de Siri (unidade)", category: "Porções", price: 2500, description: "Unidade." },
  { id: "porcao-gorgonzola", name: "Gorgonzola (porção)", category: "Porções", price: 4700, description: "Porção de gorgonzola." },
  { id: "porcao-provolone-temperado", name: "Provolone Temperado", category: "Porções", price: 5400, description: "Porção." },
  { id: "porcao-provolone-milanesa", name: "Provolone à Milanesa", category: "Porções", price: 6000, description: "Porção." },
  { id: "porcao-calabresa", name: "Calabresa (porção)", category: "Porções", price: 5600, description: "Porção de calabresa." },
  { id: "porcao-meia-frango", name: "1/2 Porção de Frango", category: "Porções", price: 3950, description: "Acompanha 2 pães sírio e 1/2 porção de maionese." },
  { id: "porcao-meia-fritas", name: "1/2 Porção de Fritas/Polenta", category: "Porções", price: 1950, description: "Batata frita ou polenta frita." },
  { id: "porcao-maionese-rose", name: "Maionese Rosê", category: "Porções", price: 1800, description: "Maionese aperitivo tipo molho rosê." },
  { id: "porcao-mini-bolinho-bacalhau", name: "Mini Bolinho de Bacalhau (10 unid)", category: "Porções", price: 4350, description: "Porção com 10 unidades." },

  // SOPAS
  { id: "sopa-diversas", name: "Sopas Diversas", category: "Sopas", price: 2850, description: "Caldo verde, frango com legumes, mandioquinha com carne, brócolis com calabresa, abóbora com carne seca e alho poró." },
  { id: "sopa-mocoto", name: "Caldo de Mocotó", category: "Sopas", price: 3000, description: "Base de mandioca com pedacinhos de mocotó." },
  { id: "sopa-pao-italiano", name: "Sopa no Pão Italiano", category: "Sopas", price: 4050, description: "Qualquer sopa servida dentro do pão italiano (inclui a sopa + acréscimo R$12)." },

  // CALZONES
  { id: "calzone-simples", name: "Calzone Simples", category: "Calzones", price: 7100, description: "Pizza fechada com mussarela, presunto e ricota.", defaultIngredients: ["mussarela", "presunto", "ricota"] },
  { id: "calzone-suple", name: "Calzone Suplê", category: "Calzones", price: 7250, description: "Pizza fechada com mussarela, presunto, ricota e ovos.", defaultIngredients: ["mussarela", "presunto", "ricota", "ovos"] },

  // PASTÉIS
  { id: "pastel-bacalhau", name: "Pastel de Bacalhau", category: "Pastéis", price: 2400, description: "Aproximadamente 100g de bacalhau do porto desfiado." },
  { id: "pastel-camarao", name: "Pastel de Camarão", category: "Pastéis", price: 2400, description: "Opção: mussarela ou Catupiry original." },
  { id: "pastel-carne-seca", name: "Pastel de Carne Seca", category: "Pastéis", price: 2400, description: "Opção: mussarela ou Catupiry original." },
  { id: "pastel-suple", name: "Pastel Suplê", category: "Pastéis", price: 2100, description: "2 ingredientes (exceto camarão, bacalhau ou carne seca)." },
  { id: "pastel-queijo-carne", name: "Pastel de Queijo ou Carne", category: "Pastéis", price: 1900, description: "Queijo ou carne." },

  // BEIRUTES
  { id: "beirute-especial", name: "Beirute Especial", category: "Beirutes", price: 5450, description: "Carne temperada, mussarela, tomate, maionese, cebola, bacon e salada.", defaultIngredients: ["carne temperada", "mussarela", "tomate", "maionese", "cebola", "bacon", "salada"] },
  { id: "beirute-light", name: "Beirute Light", category: "Beirutes", price: 5450, description: "Peito de peru, mussarela, tomate, maionese e salada.", defaultIngredients: ["peito de peru", "mussarela", "tomate", "maionese", "salada"] },
  { id: "beirute-frango", name: "Beirute Frango", category: "Beirutes", price: 5450, description: "Frango, mussarela, tomate, maionese e salada.", defaultIngredients: ["frango", "mussarela", "tomate", "maionese", "salada"] },
  { id: "beirute-tradicional", name: "Beirute Tradicional", category: "Beirutes", price: 5450, description: "Presunto, ovos, cebola, mussarela, Catupiry original e salada.", defaultIngredients: ["presunto", "ovos", "cebola", "mussarela", "catupiry original", "salada"] },
  { id: "beirute-vegetariano", name: "Beirute Vegetariano", category: "Beirutes", price: 5450, description: "Brócolis, milho, palmito, cebola, mussarela, Catupiry original e salada.", defaultIngredients: ["brócolis", "milho", "palmito", "cebola", "mussarela", "catupiry original", "salada"] },
  { id: "beirute-lombo", name: "Beirute Lombo", category: "Beirutes", price: 5450, description: "Lombo canadense, mussarela, Catupiry original e salada.", defaultIngredients: ["lombo canadense", "mussarela", "catupiry original", "salada"] },

  // MASSAS
  { id: "massa-canelone", name: "Canelone", category: "Massas", price: 5700, description: "Presunto e queijo.", defaultIngredients: ["presunto", "queijo"] },
  { id: "massa-conchiglione", name: "Conchiglione", category: "Massas", price: 5700, description: "Quatro queijos.", defaultIngredients: ["quatro queijos"] },
  { id: "massa-lasanha", name: "Lasanha", category: "Massas", price: 5700, description: "Presunto e queijo.", defaultIngredients: ["presunto", "queijo"] },
  { id: "massa-lasanha-4queijos", name: "Lasanha 4 Queijos", category: "Massas", price: 6000, description: "Molho ao sugo ou bolonhesa.", defaultIngredients: ["quatro queijos", "molho ao sugo ou bolonhesa"] },
  { id: "massa-nhoque", name: "Nhoque", category: "Massas", price: 5700, description: "Molho sugo ou bolonhesa.", defaultIngredients: ["nhoque", "molho sugo ou bolonhesa"] },
  { id: "massa-rondele", name: "Rondele", category: "Massas", price: 5700, description: "Presunto e queijo. Molho ao sugo ou à bolonhesa.", defaultIngredients: ["presunto", "queijo", "molho ao sugo ou bolonhesa"] },

  // SALADAS
  { id: "salada-light", name: "Salada Light", category: "Saladas", price: 2800, description: "Rúcula, tomate, cebola, palmito, peito de peru light em tiras, parmesão e azeitonas.", defaultIngredients: ["rúcula", "tomate", "cebola", "palmito", "peito de peru light", "parmesão", "azeitonas"] },
  { id: "salada-piacenza", name: "Salada Piacenza", category: "Saladas", price: 3000, description: "Rúcula, tomate, palmito, ervilha, milho, cebola, frango desfiado, parmesão e azeitonas.", defaultIngredients: ["rúcula", "tomate", "palmito", "ervilha", "milho", "cebola", "frango desfiado", "parmesão", "azeitonas"] },
  { id: "salada-vegetariana", name: "Salada Vegetariana", category: "Saladas", price: 3200, description: "Brócolis, escarola, palmito, milho e mussarela de búfala.", defaultIngredients: ["brócolis", "escarola", "palmito", "milho", "mussarela de búfala"] },

  // SOBREMESAS
  { id: "sobremesa-diversas", name: "Sobremesas", category: "Sobremesas", price: 1450, description: "Mousse de maracujá, mousse de chocolate, mousse prestígio, torta holandesa, pavê bombom." },

  // SUCOS
  { id: "suco-1l", name: "Suco 1L", category: "Bebidas", price: 1450, description: "Suco de 1 litro. Informe o sabor desejado." },
  { id: "suco-diversos", name: "Suco Diversos", category: "Bebidas", price: 1500, description: "Abacaxi, acerola, caju, goiaba, manga, maracujá, morango, uva." },
  { id: "suco-natural", name: "Suco Natural (Laranja ou Limão)", category: "Bebidas", price: 1700, description: "Laranja ou limão." },
  { id: "suco-especial", name: "Suco Especial", category: "Bebidas", price: 1750, description: "Laranja com acerola, laranja com 2 sabores, suco 2 sabores com leite, Limonada suíça." },
  { id: "suco-lata", name: "Suco em Lata", category: "Bebidas", price: 990, description: "Suco em lata." },

  // REFRIGERANTES
  { id: "refri-2l", name: "Refrigerante 2L", category: "Bebidas", price: 2000, description: "Refrigerante 2 litros." },
  { id: "refri-coca-1l", name: "Coca-Cola 1L", category: "Bebidas", price: 1450, description: "Coca-Cola 1 litro." },
  { id: "refri-1-5l", name: "Refrigerante 1,5L", category: "Bebidas", price: 1700, description: "Guaraná, Schweppes, H2OH." },
  { id: "refri-500ml", name: "Refrigerante 500/600ml", category: "Bebidas", price: 1000, description: "500 ou 600ml." },
  { id: "refri-lata", name: "Refrigerante Lata", category: "Bebidas", price: 900, description: "Lata de refrigerante." },
  { id: "refri-schweppes", name: "Schweppes Citrus/Tônica", category: "Bebidas", price: 990, description: "Schweppes citrus ou tônica." },
  { id: "energetico", name: "Energético Lata", category: "Bebidas", price: 1650, description: "Energético em lata." },

  // ÁGUA
  { id: "agua-sem-gas", name: "Água sem Gás", category: "Bebidas", price: 420, description: "Água mineral sem gás." },
  { id: "agua-com-gas", name: "Água com Gás", category: "Bebidas", price: 500, description: "Água mineral com gás." },

  // CERVEJAS
  { id: "cerveja-skol-lata", name: "Skol Lata", category: "Bebidas", price: 900, description: "Cerveja lata." },
  { id: "cerveja-sem-alcool", name: "Cerveja sem Álcool (Long neck)", category: "Bebidas", price: 1250, description: "Long neck sem álcool." },
  { id: "cerveja-heineken", name: "Heineken / Stella Artois (Long neck)", category: "Bebidas", price: 1250, description: "Long neck Heineken ou Stella Artois." },
  { id: "cerveja-malzbier", name: "Malzbier (Long neck)", category: "Bebidas", price: 1250, description: "Malzbier long neck." },

  // VINHOS
  { id: "vinho-pequeno", name: "Vinho Tinto Seco/Suave (pequeno)", category: "Bebidas", price: 2300, description: "Vinho tinto tamanho pequeno." },
  { id: "vinho-grande", name: "Vinho Tinto Seco/Suave (grande)", category: "Bebidas", price: 4650, description: "Vinho tinto tamanho grande." },
];

// ─── TABELA DE ADICIONAIS PAGOS (em centavos) ───────────────────────────────
// Chaves normalizadas (minúsculas, sem acento); valores por porção da pizza
// "inteira" = pizza inteira (8 pedaços), "metade" = 4 pedaços, "terco" = ~3 pedaços
// Broto (4 pedaços) usa pricing de "metade" automaticamente no servidor
export type AddonPortion = "inteira" | "metade" | "terco";
export type AddonEntry = { inteira: number; metade: number; terco: number };

export const ADDON_PRICES: Record<string, AddonEntry> = {
  // ingredientes
  "mussarela":             { inteira: 1100, metade:  600, terco:  400 },
  "catupiry":              { inteira: 1200, metade:  600, terco:  500 },
  "parmesao":              { inteira:  800, metade:  500, terco:  400 },
  "provolone":             { inteira:  800, metade:  500, terco:  400 },
  "parmesao provolone":    { inteira:  800, metade:  500, terco:  400 },
  "bacon":                 { inteira: 1100, metade:  600, terco:  400 },
  "milho":                 { inteira:  900, metade:  500, terco:  300 },
  "alho":                  { inteira:  900, metade:  500, terco:  300 },
  "batata palha":          { inteira:  900, metade:  500, terco:  300 },
  "ovo":                   { inteira:  900, metade:  500, terco:  300 },
  "ovos":                  { inteira:  900, metade:  500, terco:  300 },
  "peperoni":              { inteira: 1400, metade:  800, terco:  600 },
  "pepperoni":             { inteira: 1400, metade:  800, terco:  600 },
  "champignon":            { inteira:  900, metade:  500, terco:  400 },
  "palmito":               { inteira: 1100, metade:  600, terco:  400 },
  "gorgonzola":            { inteira: 1400, metade:  800, terco:  600 },
  "mussarela de bufala":   { inteira: 2000, metade: 1200, terco:  800 },
  "mussarela bufala":      { inteira: 2000, metade: 1200, terco:  800 },
  "bufala":                { inteira: 2000, metade: 1200, terco:  800 },
  // mais molho: cobrado por porção igual, usar "inteira" como flag
  "mais molho":            { inteira:  100, metade:  100, terco:  100 },
  // cebola extra (adicionar, não remover)
  "cebola":                { inteira:  200, metade:  100, terco:  100 },
  // trocas pagas
  "trocar parmesao mussarela":  { inteira: 800, metade: 500, terco: 400 },
  "trocar presunto peru":       { inteira: 1000, metade: 600, terco: 600 },
  "trocar mussarela catupiry":  { inteira: 700, metade: 400, terco: 300 },
  // trocar presunto por calabresa / trocar catupiry por mussarela: sem acréscimo (não entram aqui)
};

/** Normaliza o nome de um adicional para buscar na tabela */
function normalizeAddon(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, "")
    .trim();
}

/** Calcula o preço (em centavos) de um adicional pago.
 *  isBroto → porção "metade" por padrão (pode ser sobrescrito pelo campo portion).
 *  Retorna 0 se não reconhecer o ingrediente.
 */
export function calculateAddonPrice(
  ingredient: string,
  portion: AddonPortion,
  isBroto: boolean
): number {
  const key = normalizeAddon(ingredient);
  const entry = ADDON_PRICES[key];
  if (!entry) return 0;
  const effectivePortion: AddonPortion = isBroto && portion === "inteira" ? "metade" : portion;
  return entry[effectivePortion];
}

/** Retorna string formatada com os preços dos adicionais para o prompt da IA */
export function getAddonPricesText(): string {
  const fmt = (c: number) => `R$${(c / 100).toFixed(2).replace(".", ",")}`;
  return `
ADICIONAIS PAGOS (por porção da pizza):
Ingrediente              | Pizza inteira | Metade | 1 Terço
Mussarela                | ${fmt(1100)}       | ${fmt(600)}   | ${fmt(400)}
Catupiry                 | ${fmt(1200)}       | ${fmt(600)}   | ${fmt(500)}
Parmesão / Provolone     | ${fmt(800)}        | ${fmt(500)}   | ${fmt(400)}
Bacon                    | ${fmt(1100)}       | ${fmt(600)}   | ${fmt(400)}
Milho                    | ${fmt(900)}        | ${fmt(500)}   | ${fmt(300)}
Alho                     | ${fmt(900)}        | ${fmt(500)}   | ${fmt(300)}
Batata Palha             | ${fmt(900)}        | ${fmt(500)}   | ${fmt(300)}
Ovo                      | ${fmt(900)}        | ${fmt(500)}   | ${fmt(300)}
Peperoni                 | ${fmt(1400)}       | ${fmt(800)}   | ${fmt(600)}
Champignon               | ${fmt(900)}        | ${fmt(500)}   | ${fmt(400)}
Palmito                  | ${fmt(1100)}       | ${fmt(600)}   | ${fmt(400)}
Gorgonzola               | ${fmt(1400)}       | ${fmt(800)}   | ${fmt(600)}
Mussarela de Búfala      | ${fmt(2000)}       | ${fmt(1200)}  | ${fmt(800)}
Mais molho               | +${fmt(100)} (sempre)
Cebola extra             | ${fmt(200)} inteira | ${fmt(100)} metade
Trocar parmesão → mussarela | ${fmt(800)}   | ${fmt(500)}   | ${fmt(400)}
Trocar presunto → peito de peru | ${fmt(1000)} | ${fmt(600)} | ${fmt(600)}
Trocar presunto → calabresa | sem acréscimo

REGRAS DE PORÇÃO para adicionais:
- Pizza inteira: usar coluna "Pizza inteira"
- Broto (4 pedaços = metade): usar coluna "Metade"
- Meio a meio com adicional nos dois lados: usar "Pizza inteira"
- Meio a meio com adicional só em um lado: usar "Metade"
- Pizza 3 terços com adicional em 1 terço: usar "1 Terço"

MASSA / BORDAS (não têm variação por porção):
Massa Integral: +R$15,00 (somente pizza grande, não faz com borda recheada)
Borda recheada Catupiry / Cream Cheese / Cheddar: +R$16,00
Borda Vulcão Catupiry / Cream Cheese / Cheddar: +R$22,00
Borda Vulcão Mussarela: +R$25,00
`.trim();
}

export function getMenuText(): string {
  const categories = [...new Set(MENU.map(i => i.category))];
  let text = "";
  for (const cat of categories) {
    text += `\n[${cat}]\n`;
    const items = MENU.filter(i => i.category === cat);
    for (const item of items) {
      const price = `R$${(item.price / 100).toFixed(2).replace(".", ",")}`;
      const ingredients = item.defaultIngredients && item.defaultIngredients.length > 0
        ? ` (${item.defaultIngredients.join(", ")})`
        : "";
      text += `${item.name} ${price}${ingredients ? " — " + ingredients : ""}\n`;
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
