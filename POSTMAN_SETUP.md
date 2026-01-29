# Configuración y Uso de la API con Postman

Esta guía te ayudará a configurar y probar la API de arbitraje usando Postman.

## 📋 Requisitos Previos

1. **Node.js y npm** instalados
2. **Postman** instalado
3. **API Key de TraderMade** - Obtén tu clave en [tradermade.com](https://tradermade.com)

## 🚀 Configuración Inicial

### 1. Instalar Dependencias

```bash
npm install
```

### 2. Configurar Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
TRADERMADE_API_KEY=tu_api_key_aqui
PORT=3000
```

### 3. Iniciar el Servidor

```bash
npm run server
```

Verás algo como esto:
```
✅ TraderMade client initialized
🚀 Server running on http://localhost:3000
📝 API Documentation:
   GET  http://localhost:3000/health
   GET  http://localhost:3000/api/currencies
   POST http://localhost:3000/api/rates
   POST http://localhost:3000/api/validate
   POST http://localhost:3000/api/arbitrage
   POST http://localhost:3000/api/arbitrage/direct
```

## 📥 Importar Colección de Postman

### Opción 1: Importar desde archivo

1. Abre Postman
2. Haz clic en **Import** (arriba a la izquierda)
3. Selecciona el archivo `POSTMAN_COLLECTION.json`
4. La colección "Arbitrage API" aparecerá en tu workspace

### Opción 2: Crear manualmente

Puedes crear las requests manualmente usando los siguientes endpoints.

## 🔌 Endpoints Disponibles

### 1. Health Check

Verifica que el servidor esté funcionando.

**Request:**
- **Método:** GET
- **URL:** `http://localhost:3000/health`

**Response:**
```json
{
  "status": "OK",
  "message": "Arbitrage API is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

---

### 2. Get Currencies

Obtiene todas las monedas disponibles (fiat y crypto).

**Request:**
- **Método:** GET
- **URL:** `http://localhost:3000/api/currencies`

**Response:**
```json
{
  "success": true,
  "data": {
    "fiat": {
      "count": 180,
      "currencies": [...]
    },
    "crypto": {
      "count": 50,
      "currencies": [...]
    }
  }
}
```

---

### 3. Get Live Rates

Obtiene tasas en tiempo real para pares de monedas específicos.

**Request:**
- **Método:** POST
- **URL:** `http://localhost:3000/api/rates`
- **Headers:** `Content-Type: application/json`
- **Body:**
```json
{
  "pairs": ["EURUSD", "GBPUSD", "BTCUSD"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "rates": [
      {
        "base_currency": "EUR",
        "quote_currency": "USD",
        "bid": 1.0845,
        "ask": 1.0847,
        "mid": 1.0846
      }
    ],
    "count": 3
  }
}
```

---

### 4. Validate Pairs

Valida si los pares de monedas son soportados.

**Request:**
- **Método:** POST
- **URL:** `http://localhost:3000/api/validate`
- **Headers:** `Content-Type: application/json`
- **Body:**
```json
{
  "pairs": ["EURUSD", "GBPUSD", "INVALID"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "valid": ["EURUSD", "GBPUSD"],
    "invalid": ["INVALID"]
  }
}
```

---

### 5. Detect Arbitrage

Detecta oportunidades de arbitraje entre los pares especificados.

**Request:**
- **Método:** POST
- **URL:** `http://localhost:3000/api/arbitrage`
- **Headers:** `Content-Type: application/json`
- **Body:**
```json
{
  "pairs": ["EURUSD", "GBPUSD", "EURGBP"],
  "minProfitPercentage": 0.1,
  "maxPairsToAnalyze": 50
}
```

**Parámetros opcionales:**
- `minProfitPercentage`: Porcentaje mínimo de ganancia (default: 0.1)
- `maxPairsToAnalyze`: Máximo de pares a analizar (default: 50)

**Response:**
```json
{
  "success": true,
  "data": {
    "opportunities": [
      {
        "base_currency": "EUR",
        "quote_currency": "GBP",
        "theoretical_price": 0.8600,
        "actual_price": 0.8550,
        "profit_percentage": 0.58,
        "profit_amount": 0.005,
        "path": ["EURUSD", "GBPUSD", "EURGBP"]
      }
    ],
    "totalOpportunities": 1,
    "executionTime": 1250
  }
}
```

---

### 6. Direct Arbitrage

Calcula arbitraje directo entre dos pares específicos.

**Request:**
- **Método:** POST
- **URL:** `http://localhost:3000/api/arbitrage/direct`
- **Headers:** `Content-Type: application/json`
- **Body:**
```json
{
  "pair1": "EURUSD",
  "pair2": "GBPUSD"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "base_currency": "EUR",
    "quote_currency": "GBP",
    "theoretical_price": 0.8600,
    "actual_price": 0.8550,
    "profit_percentage": 0.58,
    "profit_amount": 0.005,
    "path": ["EURUSD", "GBPUSD"]
  }
}
```

O si no hay oportunidad:

```json
{
  "success": true,
  "data": null,
  "message": "No arbitrage opportunity found between these pairs"
}
```

## 🧪 Ejemplos de Testing

### Ejemplo 1: Verificar Servidor

1. Abre Postman
2. Crea una nueva request
3. Selecciona método **GET**
4. URL: `http://localhost:3000/health`
5. Envía el request
6. Deberías ver el status "OK"

### Ejemplo 2: Obtener Monedas Disponibles

1. Método: **GET**
2. URL: `http://localhost:3000/api/currencies`
3. Revisa la lista de monedas disponibles

### Ejemplo 3: Ver Tasas en Tiempo Real

1. Método: **POST**
2. URL: `http://localhost:3000/api/rates`
3. Headers: `Content-Type: application/json`
4. Body (raw JSON):
```json
{
  "pairs": ["EURUSD", "GBPUSD", "BTCUSD", "ETHUSD"]
}
```

### Ejemplo 4: Detectar Oportunidades de Arbitraje

1. Método: **POST**
2. URL: `http://localhost:3000/api/arbitrage`
3. Headers: `Content-Type: application/json`
4. Body (raw JSON):
```json
{
  "pairs": ["EURUSD", "GBPUSD", "EURGBP", "BTCUSD", "BTCEUR"],
  "minProfitPercentage": 0.05,
  "maxPairsToAnalyze": 30
}
```

## 🔧 Solución de Problemas

### Error: "TRADERMADE_API_KEY is required"

**Solución:** Verifica que tienes el archivo `.env` con tu API key:
```env
TRADERMADE_API_KEY=tu_api_key_aqui
```

### Error: Port 3000 already in use

**Solución:** Cambia el puerto en `.env`:
```env
PORT=3001
```

### No se encuentran oportunidades de arbitraje

Esto es normal. Los mercados de divisas están muy eficientes y las oportunidades de arbitraje son raras y de corta duración.

### Error de CORS

El servidor ya tiene CORS configurado para permitir todas las conexiones. Si tienes problemas, verifica que el servidor esté corriendo.

## 📊 Variables de Entorno en Postman

Puedes configurar variables en Postman para facilitar el uso:

1. Crea un Environment en Postman
2. Agrega variables:
   - `base_url`: `http://localhost:3000`
3. Usa `{{base_url}}` en tus requests

## 💡 Tips

- Empieza con **Health Check** para verificar la conexión
- Usa **Validate Pairs** antes de intentar detectar arbitraje
- Los pares de criptomonedas comúnmente soportados incluyen: `BTCUSD`, `ETHUSD`, `BTCEUR`
- Para divisas tradicionales: `EURUSD`, `GBPUSD`, `USDJPY`, etc.
- Los mínimos de ganancia sugeridos son entre 0.05% y 0.1%

## 📚 Recursos Adicionales

- [Documentación de la API](API.md)
- [README del Proyecto](README.md)
- [TraderMade API Docs](https://tradermade.com/api-docs)

## 🎯 Próximos Pasos

1. Importa la colección de Postman
2. Configura tu `.env` con tu API key
3. Inicia el servidor con `npm run server`
4. Prueba el endpoint de Health Check
5. Explora los diferentes endpoints
6. Experimenta con diferentes pares de monedas

¡Feliz testing! 🚀
