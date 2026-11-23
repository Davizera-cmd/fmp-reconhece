# FMP Reconhece — Sistema de Reconhecimento Facial

Sistema de reconhecimento e identificação facial acadêmico desenvolvido com a identidade visual e padrão institucional da **Faculdade Municipal de Palhoça (FMP)**.

---

## 🎯 Objetivo do Sistema

O objetivo deste projeto é fornecer uma plataforma moderna, acessível e intuitiva para autenticação e identificação facial biométrica, atendendo aos seguintes critérios:
- **Cadastro Facial Simplificado:** Registro restrito ao nome da pessoa e captura de imagem facial, em conformidade com as diretrizes de privacidade e LGPD (sem coleta de dados sensíveis desnecessários).
- **Identificação Biométrica Precisa:** Detecção de rostos via webcam ou envio de imagem com cálculo de compatibilidade e exibição imediata do nome identificado.
- **Tratamento de Desconhecidos:** Alerta visual instantâneo para rostos não cadastrados, com opção imediata de inclusão na base de dados.
- **Persistência e Privacidade:** Armazenamento dos novos cadastros no navegador local do usuário (`localStorage`), garantindo que nenhum dado biométrico sensível seja transmitido para servidores de terceiros.
- **Design Institucional FMP:** Interface construída com Material Design (MUI), suporte a Modo Claro e Modo Escuro nativos e paleta de cores institucional.

---

## 🛠️ Tecnologias Utilizadas

- **Framework & Bundler:** [React 18](https://react.dev/) + [Vite](https://vitejs.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Inteligência Artificial & Visão Computacional:** [modern-face-api](https://github.com/SujalXplores/modern-face-api) (TensorFlow.js 4.22.0 com redes SSD MobileNetV1, TinyFaceDetector, FaceLandmark68 e FaceRecognitionNet)
- **Interface & Componentes:** [Material UI (MUI v9)](https://mui.com/) + `@emotion/react` + `@emotion/styled` + `@mui/icons-material`
- **Roteamento:** [React Router DOM v6](https://reactrouter.com/)

---

## 🚀 Instruções de Instalação e Uso

### Pré-requisitos
- [Node.js](https://nodejs.org/) (versão 18 ou superior)
- Navegador moderno com suporte a WebGL e permissão de câmera (Chrome, Edge, Firefox, Brave, Safari)

### 1. Clonar o Repositório
```bash
git clone https://github.com/Davizera-cmd/fmp-reconhece.git
cd fmp-reconhece
```

### 2. Instalar as Dependências
```bash
npm install
```

### 3. Executar o Projeto em Desenvolvimento
```bash
npm run dev
```
Acesse a aplicação no navegador em: `http://localhost:5173/`

### 4. Gerar Build de Produção
```bash
npm run build
```
Os arquivos estáticos otimizados serão gerados no diretório `dist/`.

---

## 👨‍💻 Desenvolvido por
Trabalho acadêmico — Faculdade Municipal de Palhoça (FMP)
