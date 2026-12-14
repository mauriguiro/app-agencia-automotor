# Guía de Despliegue en la Nube (Neon + Cloudinary + GitHub + Vercel)

Esta aplicación funciona tanto **en tu PC en modo local** como **publicada en Vercel** para abrirla desde cualquier celular, tablet o computadora con login de Administrador y Vendedores.

---

## Paso 1: Crear base de datos gratis en Neon (PostgreSQL)

1. Entrá a [https://neon.tech](https://neon.tech) e iniciá sesión (podés usar tu cuenta de GitHub).
2. Hacé clic en **New Project** (ej.: `autocontrol-agencia`), elegí la región más cercana (ej. São Paulo o US East).
3. Copiá el **Connection String** (empieza con `postgresql://...sslmode=require`).
   - *Nota: No necesitás ejecutar ningún SQL a mano; la app crea todas las tablas automáticamente en Neon la primera vez que se conecta (igualmente tenés el esquema de referencia en `sql/schema.sql`).*

---

## Paso 2: Crear cuenta gratis en Cloudinary (Fotos en la nube)

1. Entrá a [https://cloudinary.com](https://cloudinary.com) y creá tu cuenta gratuita (25 GB gratis, sin tarjeta).
2. En el **Dashboard** copiá estos 3 datos:
   - `Cloud Name`
   - `API Key`
   - `API Secret`

---

## Paso 3: Subir el proyecto a GitHub

1. Creá un repositorio **privado** nuevo en GitHub (ej.: `app-agencia-automotor`).
2. En la carpeta del proyecto ejecutá:

```bash
git init
git add .
git commit -m "AutoControl Agencia - Neon + Cloudinary + Vercel + Roles"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/app-agencia-automotor.git
git push -u origin main
```

*(El archivo `.gitignore` ya protege `.env`, `data/`, `node_modules/` y `instrucciones.docx` para que nunca se suban claves ni archivos privados).*

---

## Paso 4: Publicar en Vercel

1. Entrá a [https://vercel.com](https://vercel.com) → **Add New → Project** e importá tu repositorio de GitHub.
2. En **Environment Variables** agregá estas 5 variables:
   - `DATABASE_URL` = tu Connection String de **Neon**
   - `JWT_SECRET` = una clave larga aleatoria (mínimo 32 caracteres)
   - `CLOUDINARY_CLOUD_NAME` = tu Cloud Name de **Cloudinary**
   - `CLOUDINARY_API_KEY` = tu API Key de **Cloudinary**
   - `CLOUDINARY_API_SECRET` = tu API Secret de **Cloudinary**
3. Hacé clic en **Deploy**.

---

## Paso 5: Primer ingreso e instalación en el celular (PWA)

1. Abrí la URL que te da Vercel (ej.: `https://tu-agencia.vercel.app`).
2. Como la base de Neon está nueva, aparecerá automáticamente la pantalla **Crear tu cuenta de Administrador (Dueño)**.
3. Una vez creada tu cuenta de Administrador, el registro queda cerrado y nadie externo puede entrar. Desde **Configuración y Usuarios** vas a poder crear y administrar las cuentas de tus **Vendedores** (sin acceso a costos de compra, márgenes, Caja ni borrados).
4. **Instalar como app en el celular:** abrí la URL en Chrome (Android) o Safari (iPhone) y tocá **"Agregar a pantalla de inicio" / "Instalar app"**.
