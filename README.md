# API-REST | Organizador de enlaces

**[▶ Probar interfaz React](https://victornuneez.github.io/Frontend-React/)** · **[▶ Probar interfaz VanillaJS](https://victornuneez.github.io/Frontend-VanillaJS/)**

> Ambas interfaces consumen esta API REST desplegada para demostración. El servidor de Render puede tardar al primer acceso.

Backend desarrollado con Node.js, Express y MongoDB para gestionar recursos de aprendizaje. Expone una API REST compartida por dos interfaces independientes: [Frontend-React](https://github.com/victornuneez/Frontend-React) y [Frontend-VanillaJS](https://github.com/victornuneez/Frontend-VanillaJS).

Proyecto académico orientado a practicar el diseño de endpoints, la separación de responsabilidades, la persistencia de datos y la integración entre frontend y backend.

## Funcionalidades

- Crear, consultar, editar y eliminar enlaces.
- Crear etiquetas y filtrar los recursos por categoría.
- Crear automáticamente una etiqueta si no existe al registrar un enlace.
- Agregar comentarios de hasta 100 caracteres e incrementar votos.
- Validar datos e identificadores y responder con códigos HTTP según el resultado.

## Arquitectura

```mermaid
flowchart TD
    R[Frontend React] -->|HTTP y JSON| E[Express]
    J[Frontend VanillaJS] -->|HTTP y JSON| E
    E --> A[Rutas /app: lectura]
    E --> B[Rutas /api: escritura]
    A --> C[Controladores]
    B --> C
    C --> M[Modelos Mongoose]
    M --> D[(MongoDB)]
```

La API no renderiza vistas. Recibe peticiones HTTP, ejecuta las operaciones mediante sus controladores y modelos, y devuelve respuestas JSON.

## Tecnologías

| Tecnología | Responsabilidad |
| --- | --- |
| Node.js | Entorno de ejecución |
| Express 5 | Servidor HTTP, middleware y rutas |
| Mongoose 9 | Esquemas, validación y acceso a MongoDB |
| MongoDB | Persistencia de enlaces y etiquetas |
| dotenv | Carga de variables de entorno |
| CORS | Permite peticiones desde las interfaces web |
| Nodemon | Reinicio automático durante el desarrollo |

## Estructura del proyecto

```text
API-REST/
├── server.js
├── config.js
├── routes/
│   ├── appRoutes.js
│   └── userRoutes.js
├── controller/
│   ├── appController.js
│   └── userController.js
├── models/
│   ├── linkCollection.js
│   └── tagCollection.js
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

| Archivo | Responsabilidad |
| --- | --- |
| server.js | Configura Express, CORS y middlewares, espera la conexión y registra las rutas. |
| config.js | Establece la conexión con MongoDB. |
| appRoutes.js | Define las rutas de lectura. |
| userRoutes.js | Define las rutas de escritura. |
| appController.js | Consulta etiquetas, enlaces y detalles. |
| userController.js | Gestiona altas, cambios, votos, comentarios y eliminaciones. |
| models/ | Define la estructura y validaciones de los documentos. |

## Modelos de datos

```mermaid
erDiagram
    TAG ||--o{ LINK : categoriza
    TAG {
        ObjectId _id PK
        String name UK
        Date createdAt
        Date updatedAt
    }
    LINK {
        ObjectId _id PK
        String title
        String url UK
        String description
        Number vote
        String_array comments
        ObjectId tag FK
        Date createdAt
        Date updatedAt
    }
```

Cada enlace referencia una etiqueta mediante su ObjectId. Las consultas de enlaces utilizan populate para incluir el nombre de la etiqueta. El campo url es único, vote comienza en cero y comments almacena una lista de cadenas.

## Instalación y ejecución local

Requisitos: Git, npm, Node.js 24 recomendado y una instancia accesible de MongoDB.

```bash
git clone https://github.com/victornuneez/API-REST.git
cd API-REST
npm ci
```

Crear un archivo .env en la raíz:

```env
PORT=3000
DB_URI=mongodb://127.0.0.1:27017/linkvault
```

Si se utiliza MongoDB Atlas, sustituir DB_URI por la cadena de conexión de la instancia. No publicar credenciales ni el archivo .env.

Con MongoDB disponible, iniciar el servidor:

```bash
npm run dev
```

La API escucha en http://localhost:3000 por defecto. No cuenta con una página de inicio: utilizar una ruta de la API o iniciar alguno de los frontends.

## Endpoints

Base URL: `http://localhost:3000`.

### Lectura

| Método | Ruta | Resultado |
| --- | --- | --- |
| GET | /app/links | Lista de enlaces con su etiqueta |
| GET | /app/links?id=<tagId> | Enlaces de una etiqueta |
| GET | /app/details/:id | Detalle de un enlace |
| GET | /app/tags | Lista de etiquetas |

El filtro se puede omitir o utilizar el valor Todos para consultar todos los enlaces.

### Escritura

| Método | Ruta | Cuerpo JSON | Respuesta exitosa |
| --- | --- | --- | --- |
| POST | /api/create | `{ title, url, description, tag }` | 201: `{ savedItem }` |
| POST | /api/tag | `{ name }` | 200: etiqueta guardada |
| PUT | /api/update/:id | `{ title, url, description }` | 200: enlace actualizado |
| PATCH | /api/comment/:id | `{ text }` | 200: `{ comments }` |
| PATCH | /api/vote/:id | No requiere cuerpo | 200: `{ vote }` |
| DELETE | /api/delete/:id | No requiere cuerpo | 200: `{ message }` |

### Reglas y respuestas de error

- Los campos de texto requeridos deben contener caracteres distintos de espacios.
- Las etiquetas se normalizan con trim y minúsculas.
- Los identificadores deben tener el formato hexadecimal de 24 caracteres de ObjectId.
- Los comentarios admiten hasta 100 caracteres.
- Los votos se incrementan mediante el operador $inc de MongoDB.
- El título, URL y descripción pueden editarse; el endpoint de actualización no cambia la etiqueta.

| Código HTTP | Significado |
| --- | --- |
| 400 | Datos o identificador inválidos; enlace duplicado detectado antes de guardarlo |
| 404 | Enlace o etiqueta no encontrados |
| 409 | Conflicto de unicidad detectado por MongoDB |
| 500 | Error interno |

## Ejemplo de uso

Enviar POST a `/api/create` con Content-Type application/json:

```json
{
  "title": "MDN Web Docs",
  "url": "https://developer.mozilla.org/",
  "description": "Documentación de tecnologías web",
  "tag": "JavaScript"
}
```

La API busca o crea la etiqueta javascript y guarda el enlace asociado. La respuesta devuelve el documento creado dentro de savedItem. Su campo _id permite consultar el detalle, editarlo, votarlo, comentarlo o eliminarlo.

## Comprobaciones manuales

Con Postman, Thunder Client o los frontends:

1. Crear un enlace de prueba y comprobar la respuesta 201.
2. Consultar etiquetas y filtrar por el identificador de la categoría.
3. Consultar el detalle, editar el título, agregar un comentario y votar.
4. Comprobar el rechazo de un identificador inválido y de un comentario de más de 100 caracteres.
5. Eliminar el enlace de prueba y comprobar que su detalle devuelve 404.

## Proyectos relacionados

| Repositorio | Responsabilidad |
| --- | --- |
| [Frontend-React](https://github.com/victornuneez/Frontend-React) | Interfaz declarativa con componentes y estado de React |
| [Frontend-VanillaJS](https://github.com/victornuneez/Frontend-VanillaJS) | Interfaz con manipulación directa del DOM y módulos ES |

Ambos utilizan la misma API en el puerto 3000 y comparten los datos almacenados.

## Alcance y limitaciones

Proyecto académico de ejecución local. No incorpora autenticación, autorización, paginación ni restricciones de votos por usuario. En desarrollo CORS permite cualquier origen; en producción se limita a los orígenes configurados en ALLOWED_ORIGINS. CORS no es autenticación. Las URL deben utilizar HTTP o HTTPS, sin credenciales incrustadas. No incluye una suite automatizada de pruebas; la configuración de despliegue está orientada a una demostración pública.

## Publicación de la API en Render

El archivo `render.yaml` define un servicio web gratuito de Node.js 24. Render instala dependencias mediante `npm ci` y arranca el proceso con `npm start`. El endpoint `GET /health` devuelve 200 cuando Mongoose está conectado y 503 cuando no lo está.

1. Crear una base de datos exclusiva de demostración en MongoDB Atlas, con un usuario que tenga permisos únicamente sobre esa base.
2. Configurar la lista de acceso de red de Atlas para las IP de salida del servicio Render.
3. En Render, crear un Blueprint desde este repositorio y configurar la variable privada `DB_URI` mediante el panel de Render. La URI debe indicar la base de datos de demostración.
4. Verificar `/health`, `/app/tags` y `/app/links` usando la URL HTTPS asignada por Render.
5. Configurar esa URL en Frontend-React y Frontend-VanillaJS. No publicar credenciales en los repositorios frontend.

Variables adicionales: `NODE_ENV=production`, `ALLOWED_ORIGINS=https://victornuneez.github.io` y `DEMO_MODE=true`. Render asigna PORT automáticamente. El archivo .env.example contiene configuración local sin secretos.

La demo permite operaciones de escritura públicas sobre datos compartidos y ficticios. Limita a 60 peticiones por minuto a las rutas /api por instancia (incluye intentos fallidos); no es autenticación ni protección completa contra abuso. Los datos pueden ser modificados por otros visitantes. No utilizar información privada y no conectar la demo a una base de datos real. Los campos tienen límites de longitud y se aceptan únicamente enlaces HTTP/HTTPS; no se verifica el contenido de las páginas enlazadas. El plan gratuito puede entrar en reposo. El despliegue y las pruebas de integración deben verificarse tras configurar Atlas.

## Autor

Victor Nuñez
