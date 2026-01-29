function demoTriangularCombinations(pairs: string[]) {
    const graph = new Map<string, Set<string>>();
  
    console.log("🔹 Construyendo mapa de conexiones...\n");
  
    // 1️⃣ Crear mapa: base → [quotes a las que puede ir]
    for (const pair of pairs) {
      const base = pair.slice(0, 3);
      const quote = pair.slice(3, 6);
  
      if (!graph.has(base)) graph.set(base, new Set());
      if (!graph.has(quote)) graph.set(quote, new Set());
  
      graph.get(base)!.add(quote);
    }
  
    // 2️⃣ Mostrar cómo queda el mapa
    for (const [base, quotes] of graph) {
      console.log(`${base} → ${Array.from(quotes).join(", ")}`);
    }
  
    console.log("\n🔹 Buscando triángulos A → B → C → A\n");
  
    const combos: string[][] = [];
  
    // 3️⃣ Buscar rutas triangulares
    for (const [A, Bs] of graph) {
      for (const B of Bs) {
        const Cs = graph.get(B);
        if (!Cs) continue;
  
        for (const C of Cs) {
          // Aquí el “cierre del triángulo”
          if (graph.get(C)?.has(A)) {
            const combo = [`${A}${B}`, `${B}${C}`, `${C}${A}`];
            combos.push(combo);
            console.log(`✅ Triángulo encontrado: ${A} → ${B} → ${C} → ${A}`);
          }
        }
      }
    }
  
    console.log("\n🔹 Triángulos detectados:");
    console.log(combos);
  
    return combos;
  }
  
  // Ejemplo de pares disponibles
  const pairs = [
    "BTCUSD",
    "USDEUR",
    "EURBTC",
    "ETHBTC",
    "BTCETH",
    "USDETH"
  ];
  
  // Ejecutar demo
  demoTriangularCombinations(pairs);
  