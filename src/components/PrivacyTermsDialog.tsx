import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Stack,
  Divider,
  Box,
} from "@mui/material";
import { Gavel, Security, Delete } from "@mui/icons-material";

interface PrivacyTermsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyTermsDialog({ open, onClose }: PrivacyTermsDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 1 }}>
        <Security />
        Termos de Uso e Privacidade - LGPD
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, color: "text.primary", fontSize: "1.05rem" }} gutterBottom>
              1. Finalidade do Tratamento
            </Typography>
            <Typography variant="body2" color="text.secondary" textAlign="justify">
              O sistema <strong>FMP Reconhece</strong> é um protótipo estritamente acadêmico desenvolvido no
              âmbito da Faculdade Municipal de Palhoça (FMP). A captura facial tem como objetivo exclusivo
              demonstrar a viabilidade técnica de autenticação biométrica institucional.
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, color: "text.primary", fontSize: "1.05rem" }} gutterBottom>
              2. Dados Coletados
            </Typography>
            <Typography variant="body2" color="text.secondary" textAlign="justify">
              Em estrita conformidade com as diretrizes do projeto e os princípios da LGPD (Lei nº 13.709/2018):
            </Typography>
            <Typography component="ul" variant="body2" color="text.secondary" sx={{ pl: 2, mt: 0.5 }}>
              <li><strong>Nome Completo:</strong> utilizado unicamente para identificar o indivíduo após o reconhecimento.</li>
              <li><strong>Fotografia Facial:</strong> utilizada pelo administrador para validação visual antes da aprovação do cadastro.</li>
              <li><strong>Vetor Biométrico (Descritor):</strong> representação matemática numérica unidirecional (128 posições) utilizada para comparação facial.</li>
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
              * Não são coletados dados de localização, endereço IP, dados sensíveis adicionais ou marcas corporais.
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, color: "text.primary", fontSize: "1.05rem" }} gutterBottom>
              3. Armazenamento e Segurança
            </Typography>
            <Typography variant="body2" color="text.secondary" textAlign="justify">
              O reconhecimento é executado de forma privada no servidor da aplicação. As fotografias e vetores não
              são expostos publicamente na rede para usuários comuns. O acesso à listagem e dados cadastrais é
              restrito aos administradores autenticados.
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, color: "text.primary", fontSize: "1.05rem", display: "flex", alignItems: "center", gap: 0.8 }} gutterBottom>
              4. Direito de Eliminação (Art. 18, LGPD)
            </Typography>
            <Typography variant="body2" color="text.secondary" textAlign="justify">
              O titular dos dados tem o direito de solicitar a qualquer momento a exclusão imediata e definitiva de
              seus registros biométricos e fotográficos. Ao rejeitar uma solicitação ou excluir um usuário no painel
              administrativo, o documento é permanentemente expurgado do banco de dados.
            </Typography>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          onClick={onClose}
          variant="contained"
          disableElevation
          sx={{ borderRadius: 2, px: 3, textTransform: "none", fontWeight: 600 }}
        >
          Entendido
        </Button>
      </DialogActions>
    </Dialog>
  );
}
