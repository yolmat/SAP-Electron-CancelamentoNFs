# Lopes | Cancelamento de notas fiscais

Aplicativo desktop Electron para cancelar notas SAP Business One por `DocEntry` a partir de uma planilha `.xlsx`. O app mostra o retorno de cada requisição e processa até cinco documentos simultaneamente.

## Preparar

Requer Node.js 24 e npm. Execute `npm ci`. Copie `.env.example` para `.env` e preencha `SAP_PASSWORD` localmente. O arquivo `.env` é ignorado pelo Git. Também é possível fornecer todas as variáveis diretamente no ambiente do processo. Nunca inclua credenciais em commits ou no instalador.

O endereço, empresa e usuário do ambiente de testes estão em `.env.example`. A senha fornecida para testes deve ser inserida localmente pelo operador; a publicação para produção exige credenciais e empresa apropriadas.

## Usar

Execute `npm start`. Baixe a planilha padrão pelo cabeçalho da tela e preencha a coluna A com os números `DocEntry` inteiros e positivos. A coluna B (`Numero de documento da VGV`) é informativa. Anexe a planilha, preencha o motivo e confirme a operação. Cada linha exibirá o sucesso ou a mensagem de erro devolvida pelo SAP. O botão Verificar conexão faz Login e Logout sem cancelar documentos.

**Atenção:** embora o resumo de negócio mencione `DocNum`, a rota `InvoicesService_Cancel2` solicitada recebe `Document.DocEntry`. O aplicativo usa estritamente `DocEntry`; não converte `DocNum` em `DocEntry`. Confira qual identificador sua planilha contém antes de cancelar notas.

## Verificar e distribuir

`npm test` valida leitura da planilha. `npm run dist:win` gera um ZIP Windows em `dist/` contendo o executável `.exe`; extraia o ZIP antes de executar. O processo Windows precisa receber as variáveis `SAP_*` no ambiente, ou ter um arquivo `.env` ao lado do executável. A interface pode ser desenvolvida em Linux, mas o cancelamento real depende da rede, certificado TLS e credenciais do SAP. O aplicativo mantém a validação TLS ativa. O executável ainda não possui assinatura digital.

O logo foi extraído da assinatura horizontal oficial presente no manual da marca anexado. A fonte usada é Be Vietnam Pro, base pública da Lopes Sans descrita no manual; para correspondência tipográfica exata, substitua os arquivos de fonte pelos arquivos licenciados Lopes Sans fornecidos pela marca.
