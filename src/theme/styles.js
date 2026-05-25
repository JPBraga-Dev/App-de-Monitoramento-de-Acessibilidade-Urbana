import { StyleSheet } from 'react-native';

export const cores = {
  primaria: '#21B06B',
  primariaEscura: '#1F7D4A',
  primariaPressionada: '#1F8D57',
  fundo: '#1F2329',
  superficie: '#232930',
  superficieElevada: '#29313A',
  superficieAtiva: '#1E3B2F',
  texto: '#E8E8E8',
  textoSecundario: '#A7AFB8',
  textoSuave: '#C2C7CD',
  borda: '#4A5563',
  bordaSuave: '#3E4650',
  branco: '#FFFFFF',
  sucesso: '#21B06B',
  aviso: '#E4A11B',
  intermediario: '#E67E22',
  critico: '#DC2626',
  estrela: '#F1B500',
};

const styles = StyleSheet.create({
  container_centralizado: {
    flex: 1,
    backgroundColor: cores.fundo,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  container_padrao: {
    flex: 1,
    backgroundColor: cores.fundo,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  botao_voltar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: cores.borda,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  header_titulo: {
    fontSize: 22,
    fontWeight: '700',
    color: cores.texto,
  },
  logo_circulo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: cores.primaria,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  logo_titulo: {
    textAlign: 'center',
    color: cores.texto,
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 24,
  },
  campo: {
    marginBottom: 14,
  },
  label: {
    color: cores.texto,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 12,
    backgroundColor: cores.superficie,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: cores.texto,
  },
  link_direita: {
    alignSelf: 'flex-end',
    marginTop: 6,
    marginBottom: 18,
  },
  link_texto: {
    color: cores.primaria,
    fontWeight: '600',
  },
  botao_primario: {
    marginTop: 8,
    backgroundColor: cores.primaria,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botao_primario_desabilitado: {
    opacity: 0.6,
  },
  botao_primario_texto: {
    color: cores.branco,
    fontSize: 16,
    fontWeight: '700',
  },
  rodape: {
    marginTop: 22,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  rodape_texto: {
    color: cores.textoSecundario,
  },
  rodape_link: {
    color: cores.primaria,
    fontWeight: '700',
  },
  termos_linha: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginVertical: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: cores.superficie,
    marginTop: 2,
  },
  checkbox_marcado: {
    backgroundColor: cores.primaria,
    borderColor: cores.primaria,
  },
  termos_texto: {
    flex: 1,
    color: cores.textoSecundario,
    lineHeight: 20,
  },
  termos_link: {
    color: cores.primaria,
    fontWeight: '600',
  },
  titulo_secao: {
    fontSize: 24,
    fontWeight: '700',
    color: cores.texto,
    textAlign: 'center',
  },
  descricao: {
    color: cores.textoSecundario,
    marginTop: 8,
    marginBottom: 20,
    lineHeight: 20,
  },
  icone_grande: {
    alignSelf: 'center',
    marginBottom: 16,
  },
  info_card: {
    marginTop: 16,
    backgroundColor: cores.superficie,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  info_card_texto: {
    color: cores.textoSecundario,
    lineHeight: 19,
  },
});

export default styles;

