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
} from "@mui/icons-material";
import CameraCapture, { FaceResult } from "@/components/CameraCapture";
import QuickRegister, { RegisterPayload } from "@/components/QuickRegister";
import PersonDatabaseDrawer from "@/components/PersonDatabaseDrawer";
import { AdminLoginDialog } from "@/components/AdminLoginDialog";
import { useFaceRecognition } from "@/hooks/useFaceRecognition";
import { useAuthAdmin } from "@/hooks/useAuthAdmin";
import { useColorMode } from "@/theme/ThemeProvider";
import { distanceToSimilarityPercent } from "@/lib/faceDescriptorSimilarity";

import fmpLightLogo from "@/assets/logo/fmplight.jpeg";
import fmpDarkLogo from "@/assets/logo/fmpdark.jpeg";

type AppState = "camera" | "result" | "register";

export default function Index() {
  const { mode, toggleColorMode } = useColorMode();
  const { isAdmin, login, logout } = useAuthAdmin();
  const {
    loading,
    loadError,
    modelsLoaded,
    dbReady,
    persons,
    matchAllFacesRemote,
    extractSingleDescriptor,
    detectLiveFace,
    addPerson,
    updatePerson,
    removePerson,
    importPersonsJSON,
  } = useFaceRecognition();

  const [state, setState] = useState<AppState>("camera");
  const [scanning, setScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [faceResults, setFaceResults] = useState<FaceResult[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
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
        const text = err instanceof Error ? err.message : "Erro ao reconhecer rosto.";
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

      if (isAdmin) {
        await addPerson(payload.name, capturedImage, payload.additionalPhotos);
        reset();
        return;
      }

      const descriptor = await extractSingleDescriptor(capturedImage);
      if (!descriptor) {
        setStatusMessage({ type: "error", text: "Não foi possível extrair o vetor facial da foto." });
        return;
      }

      const response = await fetch("/api/solicitar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: payload.name,
          photoDataUrl: capturedImage,
          descriptor,
          lgpdAccepted: payload.lgpdAccepted,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setStatusMessage({
          type: "error",
          text: data.error || "Erro ao enviar solicitação de cadastro.",
        });
        return;
      }

      reset();
      setStatusMessage({
        type: "success",
        text: "Solicitação enviada! Aguarde a aprovação do administrador.",
      });
    },
    [addPerson, capturedImage, extractSingleDescriptor, isAdmin]
  );

  const reset = () => {
    setState("camera");
    setCapturedImage(null);
    setFaceResults([]);
  };

  if (loadError) {
    return (
      <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", p: 3 }}>
        <Card sx={{ maxWidth: 440, p: 3, textAlign: "center", border: 1, borderColor: "divider" }}>
          <Alert severity="error" sx={{ mb: 2 }}>
            Não foi possível carregar os modelos de reconhecimento facial.
          </Alert>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {loadError}
          </Typography>
          <Button variant="contained" color="primary" onClick={() => window.location.reload()}>
            Tentar Novamente
          </Button>
        </Card>
      </Box>
    );
  }

  if (!modelsLoaded || !dbReady || loading) {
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
          Carregando modelos e base de dados...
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
        <Container maxWidth="md">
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

            <Stack direction="row" spacing={1.5} alignItems="center">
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
                    Cadastros
                    <Chip
                      label={persons.length}
                      size="small"
                      color="primary"
                      sx={{ ml: 1, height: 20, fontSize: "0.75rem", fontWeight: "bold" }}
                    />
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

      <Container maxWidth="sm" sx={{ py: 4, flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
        {state === "camera" && (
          <>
            <CameraCapture
              onCapture={() => {}}
              onMultiCapture={handleMultiCapture}
              onReset={reset}
              scanning={scanning}
              faceResults={faceResults}
              onDetectFaceLive={detectLiveFace}
            />

            {faceResults.length > 0 && (
              <Stack spacing={2} sx={{ mt: 1 }}>
                {knownFaces.map((r, i) => (
                  <Paper
                    key={i}
                    elevation={0}
                    sx={{
                      p: 2,
                      display: "flex",
                      alignItems: "center",
                      gap: 2,
                      border: 0,
                      boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)",
                      borderRadius: 2.5,
                      bgcolor: "background.paper",
                    }}
                  >
                    <Avatar
                      src={r.person!.imageSrc}
                      alt={r.person!.name}
                      sx={{ width: 48, height: 48, boxShadow: 1 }}
                    />
                    <Box sx={{ flex: 1 }}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="subtitle2" fontWeight="bold">
                          {r.person!.name}
                        </Typography>
                        <CheckCircle color="success" sx={{ fontSize: 18 }} />
                      </Stack>
                      <Typography variant="caption" color="text.secondary">
                        Similaridade biométrica: {distanceToSimilarityPercent(r.distance)}%
                      </Typography>
                    </Box>
                  </Paper>
                ))}

                {unknownFaces.map((_, i) => (
                  <Paper
                    key={`unknown-${i}`}
                    elevation={0}
                    sx={{
                      p: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                      border: 0,
                      boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)",
                      borderRadius: 2.5,
                      bgcolor: "background.paper",
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <Avatar sx={{ bgcolor: "action.hover", color: "error.main", width: 44, height: 44 }}>
                        <PersonOff fontSize="small" />
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2" fontWeight="bold">
                          Rosto Não Reconhecido
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Pessoa não cadastrada na base
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      disableElevation
                      startIcon={<PersonAdd />}
                      onClick={() => setState("register")}
                      sx={{ borderRadius: 2, px: 2, py: 0.8, fontWeight: 600 }}
                    >
                      Cadastrar
                    </Button>
                  </Paper>
                ))}
              </Stack>
            )}
          </>
        )}

        {state === "result" && (
          <Paper
            elevation={0}
            sx={{
              p: 4,
              textAlign: "center",
              border: 1,
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <Typography variant="h6" gutterBottom fontWeight="bold">
              Nenhum rosto identificado
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Posicione o rosto dentro da área demarcada da câmera com iluminação frontal adequada.
            </Typography>
            <Button variant="contained" color="primary" onClick={reset} sx={{ borderRadius: 2 }}>
              Tentar Novamente
            </Button>
          </Paper>
        )}

        {state === "register" && capturedImage && (
          <QuickRegister
            capturedImage={capturedImage}
            onRegister={handleRegister}
            onCancel={() => setState("camera")}
          />
        )}
      </Container>

      <PersonDatabaseDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        persons={persons}
        onRemovePerson={removePerson}
        onUpdatePerson={updatePerson}
        onImportJSON={importPersonsJSON}
      />

      <AdminLoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLogin={login}
      />

      {statusMessage && (
        <Box sx={{ position: "fixed", bottom: 24, right: 24, zIndex: 1400, maxWidth: 420 }}>
          <Alert severity={statusMessage.type} onClose={() => setStatusMessage(null)} variant="filled">
            {statusMessage.text}
          </Alert>
        </Box>
      )}

      <Box
        component="footer"
        sx={{
          py: 2.5,
          textAlign: "center",
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        <Typography variant="caption" color="text.secondary">
          Faculdade Municipal de Palhoça - Sistema de Reconhecimento Facial
        </Typography>
      </Box>
    </Box>
  );
}
