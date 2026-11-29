# Practicá invirtiendo

Simulador con plata ficticia (US$ 10.000) y precios reales de acciones, ETFs y criptomonedas.

## Qué hay en la carpeta
- `server.js`: el servidor. Trae los precios y esconde tu clave.
- `public/index.html`: la página que ven los chicos.
- `package.json`: le dice al hosting cómo arrancar.

## Paso a paso para ponerlo online (gratis)

### 1. Sacar la clave de precios
1. Entrá a https://finnhub.io y creá una cuenta gratis.
2. En el panel vas a ver tu **API key**. Copiala.
(Las criptos usan CoinGecko y no necesitan clave.)

### 2. Subir el código a GitHub
1. Creá una cuenta en https://github.com y un repositorio nuevo.
2. Subí estos archivos manteniendo la carpeta `public`.

### 3. Publicarlo en Render
1. Creá una cuenta en https://render.com e iniciá sesión con GitHub.
2. New > Web Service > elegí tu repositorio.
3. Runtime: **Node**. Build command: dejalo vacío o `npm install`. Start command: `node server.js`.
4. En **Environment** agregá la variable `FINNHUB_API_KEY` con tu clave.
5. Deploy. En unos minutos Render te da un link para compartir.

## Probarlo en tu compu
Con Node 18 o más:

    FINNHUB_API_KEY=tu_clave node server.js

Después abrí http://localhost:3000

## Para saber
- El plan gratis de Render se "duerme" si nadie entra y la primera visita tarda unos segundos.
- La cartera de cada persona se guarda en su propio navegador.
- Revisá los límites vigentes del plan gratis de Finnhub y CoinGecko.
- Para cambiar qué activos aparecen, editá las listas `STOCKS` y `CRYPTO` en `server.js`.
