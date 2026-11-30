import { useState, useCallback } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Button,
  Card,
  IconButton,
  Tooltip,
  CircularProgress,
  Alert,
  Stack,
  Avatar,
  Paper,
  Chip,
  Badge,
} from "@mui/material";
import {
  Brightness4,
  Brightness7,
  Group,
  CheckCircle,
  PersonOff,
  PersonAdd,
  AdminPanelSettings,
  Logout,
  Gavel,
  Security,
  HowToReg,
} from "@mui/icons-material";
import { Snackbar, Slide } from "@mui/material";
import CameraCapture, { FaceResult } from "@/components/CameraCapture";
import QuickRegister, { RegisterPayload } from "@/components/QuickRegister";
import PersonDatabaseDrawer from "@/components/PersonDatabaseDrawer";
import { AdminLoginDialog } from "@/components/AdminLoginDialog";
import { PrivacyTermsDialog } from "@/components/PrivacyTermsDialog";
import { PublicStatusDialog } from "@/components/PublicStatusDialog";
import { useFaceRecognition } from "@/hooks/useFaceRecognition";
import { useAuthAdmin } from "@/hooks/useAuthAdmin";
import { useFirestoreFaces } from "@/hooks/useFirestoreFaces";
import { useColorMode } from "@/theme/ThemeProvider";
import { compressImageToDataUrl } from "@/lib/imageCompression";

import fmpLightLogo from "@/assets/logo/fmplight.jpeg";
import fmpDarkLogo from "@/assets/logo/fmpdark.jpeg";

type AppState = "camera" | "result" | "register";

export default function Index() {
  const { mode, toggleColorMode } = useColorMode();
  const { isAdmin, login, logout } = useAuthAdmin();
  const {
    faces,
    pendingFaces,
    approvedFaces,
    approveFace,
    deleteFace,
    updateFace,
    createFace,
  } = useFirestoreFaces(isAdmin);

  const {
    loading,
    loadError,
    modelsLoaded,
    matchAllFacesRemote,
    extractSingleDescriptor,
    detectLiveFace,
  } = useFaceRecognition();

  const [state, setState] = useState<AppState>("camera");
  const [scanning, setScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [faceResults, setFaceResults] = useState<FaceResult[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [statusListOpen, setStatusListOpen] = useState(false);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleMultiCapture = useCallback(
    async (imageDataUrl: string) => {
      setCapturedImage(imageDataUrl);
      setStatusMessage(null);
      setScanning(true);

      const img = new Image();
      img.src = imageDataUrl;
      await new Promise((resolve) => {
        img.onload = resolve;
      });

      try {
        const results = await matchAllFacesRemote(img);
        setFaceResults(results);
        if (results.length === 0) {
          setState("result");
        }
      } catch (err) {
        const text = err instanceof Error ? err.message : "Erro ao consultar serviço de reconhecimento.";
        setStatusMessage({ type: "error", text });
      } finally {
        setScanning(false);
      }
    },
    [matchAllFacesRemote]
  );

  const handleRegister = useCallback(
    async (payload: RegisterPayload) => {
      if (!capturedImage) return;
      setStatusMessage(null);

      try {
        const compressedMain = await compressImageToDataUrl(capturedImage);
        const mainDesc = await extractSingleDescriptor(compressedMain);
        if (!mainDesc) {
          setStatusMessage({ type: "error", text: "Não foi possível detectar um rosto nítido na foto capturada." });
          return;
        }

        const descriptors: Array<{ values: number[] }> = [{ values: mainDesc }];
        const compressedExtras: string[] = [];

        for (const extra of payload.additionalPhotos) {
          const comp = await compressImageToDataUrl(extra);
          compressedExtras.push(comp);
          const desc = await extractSingleDescriptor(comp);
          if (desc) {
            descriptors.push({ values: desc });
          }
        }

        const response = await fetch("/api/solicitar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: payload.name,
            photoDataUrl: compressedMain,
            extraPhotos: compressedExtras,
            descriptors,
            lgpdAccepted: payload.lgpdAccepted,
          }),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || "Erro ao registrar solicitação no servidor.");
        }

        reset();
        setStatusMessage({
          type: "success",
          text: "Solicitação enviada com sucesso! Aguarde a aprovação do administrador institucional.",
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Falha ao enviar cadastro.";
        setStatusMessage({ type: "error", text: msg });
      }
    },
    [capturedImage, extractSingleDescriptor]
  );

  const reset = () => {
    setState("camera");
    setCapturedImage(null);
    setFaceResults([]);
  };

  if (loadError) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Alert severity="error">
          Erro ao inicializar inteligência facial: {loadError}
        </Alert>
      </Container>
    );
  }

  if (loading || !modelsLoaded) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
        }}
      >
        <CircularProgress size={46} color="primary" />
        <Typography variant="body2" color="text.secondary" fontWeight="bold">
          Carregando modelos neurais e ambiente institucional...
        </Typography>
      </Box>
    );
  }

  const unknownFaces = faceResults.filter((r) => r.person === null);
  const knownFaces = faceResults.filter((r) => r.person !== null);
  const currentLogo = mode === "dark" ? fmpDarkLogo : fmpLightLogo;

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: mode === "light" ? "#ffffff" : "#000000",
          color: mode === "light" ? "#1f2937" : "#ffffff",
          borderBottom: 1,
          borderColor: mode === "light" ? "divider" : "#1f1f1f",
          py: 0.5,
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: "space-between", minHeight: 90 }}>
            <Stack direction="row" alignItems="center" spacing={2.5}>
              <Box
                component="img"
                src={currentLogo}
                alt="Faculdade Municipal de Palhoça"
                sx={{
                  height: { xs: 58, sm: 72 },
                  width: "auto",
                  objectFit: "contain",
                  display: "block",
                }}
              />
              <Box
                sx={{
                  borderLeft: 1,
                  borderColor: "divider",
                  pl: 2.5,
                  display: { xs: "none", sm: "flex" },
                  flexDirection: "column",
                  justifyContent: "center",
                }}
              >
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  sx={{
                    color: "primary.main",
                    lineHeight: 1.2,
                    fontSize: "1.2rem",
                  }}
                >
                  FMP Reconhece
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: mode === "light" ? "text.secondary" : "#9ca3af",
                    fontSize: "0.78rem",
                    fontWeight: 500,
                    lineHeight: 1.2,
                  }}
                >
                  Sistema de Reconhecimento Facial
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ flexWrap: "nowrap" }}>
              <Button
                variant="text"
                color="inherit"
                startIcon={<HowToReg fontSize="small" />}
                onClick={() => setStatusListOpen(true)}
                sx={{
                  bgcolor: mode === "light" ? "#f1f3f5" : "#1e1e1e",
                  color: mode === "light" ? "#212529" : "#f8f9fa",
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  px: 1.8,
                  py: 0.8,
                  whiteSpace: "nowrap",
                  borderRadius: 2.5,
                  display: { xs: "none", sm: "inline-flex" },
                  "&:hover": {
                    bgcolor: mode === "light" ? "#e9ecef" : "#2a2a2a",
                  },
                }}
              >
                Consultar Status
              </Button>

              <Button
                variant="text"
                color="inherit"
                startIcon={<Security fontSize="small" />}
                onClick={() => setTermsOpen(true)}
                sx={{
                  bgcolor: mode === "light" ? "#f1f3f5" : "#1e1e1e",
                  color: mode === "light" ? "#212529" : "#f8f9fa",
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  px: 1.8,
                  py: 0.8,
                  whiteSpace: "nowrap",
                  borderRadius: 2.5,
                  display: { xs: "none", md: "inline-flex" },
                  "&:hover": {
                    bgcolor: mode === "light" ? "#e9ecef" : "#2a2a2a",
                  },
                }}
              >
                Termos de Uso
              </Button>

              {isAdmin ? (
                <>
                  <Button
                    variant="text"
                    color="inherit"
                    startIcon={<Group fontSize="small" />}
                    onClick={() => setDrawerOpen(true)}
                    sx={{
                      bgcolor: mode === "light" ? "#f1f3f5" : "#1e1e1e",
                      color: mode === "light" ? "#212529" : "#f8f9fa",
                      textTransform: "none",
                      fontWeight: 600,
                      fontSize: "0.85rem",
                      px: 2,
                      py: 0.8,
                      borderRadius: 2.5,
                      "&:hover": {
                        bgcolor: mode === "light" ? "#e9ecef" : "#2a2a2a",
                      },
                    }}
                  >
                    Painel Admin
                    <Badge
                      badgeContent={pendingFaces.length}
                      color="warning"
                      sx={{ ml: 1, "& .MuiBadge-badge": { fontSize: "0.72rem", height: 18, minWidth: 18 } }}
                    >
                      <Chip
                        label={approvedFaces.length}
                        size="small"
                        color="primary"
                        sx={{ height: 20, fontSize: "0.75rem", fontWeight: "bold" }}
                      />
                    </Badge>
                  </Button>
                  <Tooltip title="Sair do modo Admin">
                    <IconButton
                      color="inherit"
                      onClick={logout}
                      sx={{
                        bgcolor: mode === "light" ? "#f1f3f5" : "#1e1e1e",
                        color: mode === "light" ? "#212529" : "#f8f9fa",
                        borderRadius: 2.5,
                        p: 1.1,
                        "&:hover": {
                          bgcolor: mode === "light" ? "#e9ecef" : "#2a2a2a",
                        },
                      }}
                    >
                      <Logout fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </>
              ) : (
                <Button
                  variant="text"
                  color="inherit"
                  startIcon={<AdminPanelSettings fontSize="small" />}
                  onClick={() => setLoginOpen(true)}
                  sx={{
                    bgcolor: mode === "light" ? "#f1f3f5" : "#1e1e1e",
                    color: mode === "light" ? "#212529" : "#f8f9fa",
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    px: 2,
                    py: 0.8,
                    borderRadius: 2.5,
                    "&:hover": {
                      bgcolor: mode === "light" ? "#e9ecef" : "#2a2a2a",
                    },
                  }}
                >
                  Admin
                </Button>
              )}

              <Tooltip title={mode === "dark" ? "Mudar para Modo Claro" : "Mudar para Modo Escuro"}>
                <IconButton
                  color="inherit"
                  onClick={toggleColorMode}
                  sx={{
                    bgcolor: mode === "light" ? "#f1f3f5" : "#1e1e1e",
                    color: mode === "light" ? "#212529" : "#f8f9fa",
                    borderRadius: 2.5,
                    p: 1.1,
                    "&:hover": {
                      bgcolor: mode === "light" ? "#e9ecef" : "#2a2a2a",
                    },
                  }}
                >
                  {mode === "dark" ? <Brightness7 fontSize="small" /> : <Brightness4 fontSize="small" />}
                </IconButton>
              </Tooltip>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 4, flex: 1, display: "flex", flexDirection: "column" }}>
        <CameraCapture
          scanning={scanning}
          onCapture={handleMultiCapture}
          onReset={reset}
          activeTab={state}
          faceResults={faceResults}
          onDetectFaceLive={detectLiveFace}
        />

        {knownFaces.length > 0 && (
          <Stack spacing={2} sx={{ mt: 3 }}>
            {knownFaces.map((result, idx) => (
              <Card
                key={idx}
                elevation={0}
                sx={{
                  p: 2.2,
                  borderRadius: 3.5,
                  boxShadow: "0 6px 24px rgba(0, 0, 0, 0.06)",
                  bgcolor: "background.paper",
                  border: 1,
                  borderColor: "divider",
                }}
              >
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2.2} alignItems={{ xs: "stretch", sm: "center" }}>
                  <Avatar
                    src={result.person?.imageSrc || undefined}
                    alt={result.person?.name}
                    sx={{
                      width: 58,
                      height: 58,
                      borderRadius: 2.5,
                      boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                      border: 2,
                      borderColor: "primary.main",
                      bgcolor: "primary.main",
                      color: "white",
                    }}
                  >
                    <CheckCircle sx={{ fontSize: 32 }} />
                  </Avatar>
                  <Box sx={{ flex: 1 }}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.3 }}>
                      <Chip
                        label="Identificado com Sucesso"
                        color="success"
                        size="small"
                        sx={{ fontWeight: 700, height: 22, fontSize: "0.72rem" }}
                      />
                    </Stack>
                    <Typography variant="h6" fontWeight={800} sx={{ lineHeight: 1.25 }}>
                      {result.person?.name}
                    </Typography>
                    {result.distance !== null && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.3 }}>
                        Índice de proximidade biométrica: {(result.distance).toFixed(3)}
                      </Typography>
                    )}
                  </Box>
                </Stack>
              </Card>
            ))}
          </Stack>
        )}

        {unknownFaces.length > 0 && (
          <Card
            elevation={0}
            sx={{
              mt: 3,
              p: 2.2,
              borderRadius: 3.5,
              boxShadow: "0 6px 24px rgba(0, 0, 0, 0.06)",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
            }}
          >
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2.2} alignItems={{ xs: "stretch", sm: "center" }}>
              <Avatar
                sx={{
                  bgcolor: "error.main",
                  color: "white",
                  width: 58,
                  height: 58,
                  borderRadius: 2.5,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                }}
              >
                <PersonOff sx={{ fontSize: 32 }} />
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.3 }}>
                  <Chip
                    label="Não Reconhecido"
                    color="error"
                    size="small"
                    sx={{ fontWeight: 700, height: 22, fontSize: "0.72rem" }}
                  />
                </Stack>
                <Typography variant="body2" color="text.secondary" fontWeight={500}>
                  Rosto não encontrado na base de dados ativa.
                </Typography>
              </Box>
              <Button
                variant="contained"
                color="primary"
                startIcon={<PersonAdd />}
                onClick={() => setRegisterModalOpen(true)}
                sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700, px: 2.5 }}
              >
                Solicitar Cadastro
              </Button>
            </Stack>
          </Card>
        )}

        {state === "result" && faceResults.length === 0 && (
          <Paper
            elevation={0}
            sx={{
              mt: 3,
              p: 3,
              textAlign: "center",
              borderRadius: 3,
              boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)",
            }}
          >
            <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
              Nenhum rosto foi identificado na captura. Posicione-se bem em frente à câmera e certifique-se da iluminação.
            </Typography>
            <Button variant="contained" color="primary" onClick={reset} sx={{ borderRadius: 2, textTransform: "none" }}>
              Tentar Novamente
            </Button>
          </Paper>
        )}

        {capturedImage && (
          <QuickRegister
            open={registerModalOpen}
            capturedImage={capturedImage}
            onRegister={async (payload) => {
              await handleRegister(payload);
              setRegisterModalOpen(false);
            }}
            onCancel={() => setRegisterModalOpen(false)}
          />
        )}
      </Container>

      <PersonDatabaseDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        faces={faces}
        pendingFaces={pendingFaces}
        approvedFaces={approvedFaces}
        onApproveFace={approveFace}
        onDeleteFace={deleteFace}
        onCreateFace={createFace}
        onUpdateFace={updateFace}
        onExtractDescriptor={extractSingleDescriptor}
      />

      <AdminLoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLogin={login}
      />

      <PrivacyTermsDialog
        open={termsOpen}
        onClose={() => setTermsOpen(false)}
      />

      <PublicStatusDialog
        open={statusListOpen}
        onClose={() => setStatusListOpen(false)}
      />

      <Snackbar
        open={Boolean(statusMessage)}
        autoHideDuration={5000}
        onClose={() => setStatusMessage(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        TransitionComponent={(props) => <Slide {...props} direction="up" />}
      >
        <Alert
          severity={statusMessage?.type || "info"}
          onClose={() => setStatusMessage(null)}
          variant="filled"
          elevation={6}
          sx={{
            borderRadius: 2.5,
            fontWeight: 600,
            boxShadow: "0 8px 24px rgba(0,0,0,0.16)",
          }}
        >
          {statusMessage?.text}
        </Alert>
      </Snackbar>

      <Box
        component="footer"
        sx={{
          py: 2.5,
          textAlign: "center",
          borderTop: 1,
          borderColor: "divider",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 2,
        }}
      >
        <Typography variant="caption" color="text.secondary">
          Faculdade Municipal de Palhoça - Sistema de Reconhecimento Facial
        </Typography>
        <Button
          size="small"
          onClick={() => setTermsOpen(true)}
          sx={{ textTransform: "none", fontSize: "0.75rem", color: "text.secondary", p: 0 }}
        >
          Termos e Privacidade
        </Button>
      </Box>
    </Box>
  );
}
