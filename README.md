# FMP Reconhece — Sistema de Reconhecimento Facial

Sistema acadêmico de reconhecimento e identificação facial desenvolvido com a identidade visual e padrão institucional da **Faculdade Municipal de Palhoça (FMP)**.

---

## 🎯 Objetivo e Arquitetura

O projeto fornece uma plataforma moderna e segura para identificação facial biométrica, seguindo os princípios da **LGPD (Lei nº 13.709/2018)**:

- **Coleta Mínima de Dados:** O cadastro armazena apenas o **Nome Completo**, **Fotografia Facial** (comprimida) e o **Vetor Biométrico** (descritor numérico unidirecional de 128 posições). Não há coleta de localização, marcas corporais ou dados sensíveis adicionais.
- **Reconhecimento Privado no Servidor:** A extração do vetor ocorre localmente no navegador, e a comparação biométrica é executada de forma isolada em funções serverless (`/api/reconhecer`), evitando exposição de fotos ou vetores na rede.
- **Duplo Limiar de Segurança:** O nome é identificado com distância euclidiana $\le 0.50$, enquanto a exibição da foto cadastrada no card de confirmação só é liberada pelo servidor com alta certeza ($\le 0.33$, equivalente a $\ge 70\%$).
- **Painel Administrativo Autenticado:** Acesso protegido via **Firebase Authentication** (com cadastro público desativado) e **Firestore Rules**, permitindo aprovar, rejeitar (exclusão definitiva / *drop total*), editar multifotos e exportar/importar backups em JSON.
- **Consulta Pública Transparente:** Usuários comuns podem acompanhar o status da solicitação (Pendente/Aprovado) pelo nome sem exposição de imagens ou biometria.

---

## 🛠️ Tecnologias Utilizadas

- **Front-end:** [React 18](https://react.dev/) + [Vite](https://vitejs.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Material UI (MUI)](https://mui.com/)
- **Visão Computacional:** [modern-face-api](https://github.com/SujalXplores/modern-face-api) (TensorFlow.js 4.22.0 com SSD MobileNetV1, TinyFaceDetector, FaceLandmark68 e FaceRecognitionNet)
- **Backend Serverless:** [Vercel Functions](https://vercel.com/docs/functions) (`api/reconhecer.ts`, `api/solicitar.ts`, `api/status.ts`)
- **Banco de Dados & Autenticação:** [Firebase Auth](https://firebase.google.com/docs/auth) + [Cloud Firestore](https://firebase.google.com/docs/firestore)

---

## 🚀 Instalação e Execução Local

### Pré-requisitos
- [Node.js](https://nodejs.org/) (versão 18 ou superior)
- Conta no Firebase (Auth + Firestore) e na Vercel (para rodar as rotas `/api/*`)

### 1. Clonar e Instalar
```bash
git clone https://github.com/Davizera-cmd/fmp-reconhece.git
cd fmp-reconhece
npm install
```

### 2. Variáveis de Ambiente
Crie um arquivo `.env.local` na raiz (não versionado) com a chave do Firebase Admin SDK:
```env
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"..."}
```

### 3. Executar Localmente
```bash
npx vercel dev
```

### 4. Build de Produção
```bash
npm run build
```

---

## 👨‍💻 Desenvolvido por
Trabalho acadêmico - Faculdade Municipal de Palhoça (FMP)
