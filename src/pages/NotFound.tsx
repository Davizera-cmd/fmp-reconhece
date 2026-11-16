import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Box, Button, Typography, Paper } from "@mui/material";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: Página não encontrada em:", location.pathname);
  }, [location.pathname]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 3,
      }}
    >
      <Paper elevation={3} sx={{ p: 5, textAlign: "center", maxWidth: 400 }}>
        <Typography variant="h2" color="primary" fontWeight="bold" gutterBottom>
          404
        </Typography>
        <Typography variant="h6" gutterBottom>
          Página não encontrada
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          A rota que você tentou acessar não existe.
        </Typography>
        <Button variant="contained" component={Link} to="/">
          Voltar ao início
        </Button>
      </Paper>
    </Box>
  );
};

export default NotFound;
