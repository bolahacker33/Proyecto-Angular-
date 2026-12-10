# CineTown Web

Aplicación cliente en Angular para el cine CineTown, del Ecosistema SafaReyes (2º DAW, DWEC). Consume la API REST CineLuis, hecha en Spring Boot.

## Requisitos

- Node.js y npm
- Angular CLI (se usa con `npx`)
- Java 21 o superior y PostgreSQL, para la API CineLuis

## Cómo levantar el proyecto

1. Arrancar la API CineLuis desde su carpeta, con las variables de la base de datos definidas (`DB_URL`, `DB_USER`, `DB_PASSWORD`, `DB_SCHEMA`) y el secreto del token en `JWT_SECRET` (32 caracteres o más):

        ./mvnw spring-boot:run

2. Instalar las dependencias del cliente:

        npm install

3. Arrancar la aplicación y abrir `http://localhost:4200`:

        npx ng serve --port 4200

La URL de la API se configura en `src/environments/environment.ts`.

## Roles

| Rol | Qué puede hacer |
| --- | --- |
| CLIENTE | Ver la cartelera y el detalle de las películas, comprar entradas, ver y cancelar sus compras |
| TAQUILLA | Vender entradas y consultar todas las compras |
| ADMIN | Gestionar películas, programar sesiones y ver informes |

## Autenticación

El login hace `POST /api/v1/auth/login` y la API devuelve un token JWT. El token se guarda en `sessionStorage` con su caducidad. El interceptor lo envía como `Authorization: Bearer` en cada petición, y la sesión se cierra sola cuando el token caduca o la API responde 401. Los guards protegen las rutas según la sesión y el rol.

## Estructura

- `models`: interfaces y clases del dominio
- `services`: servicios con HttpClient y de autenticación
- `components`: componentes reutilizables
- `pages`: una carpeta por vista
- `guards`: protección de rutas por sesión y rol
- `interceptors`: envío del token JWT
- `utils`: funciones propias (precios, formatos, validaciones)

## Pantalla destacada

La compra de entradas (`/sesiones`) se actualiza sola cada 10 segundos para mostrar los asientos libres.

## API real y datos simulados

Todas las pantallas funcionan contra la API real CineLuis. No se usan datos simulados.
