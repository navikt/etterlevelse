package no.nav.data.etterlevelse.export;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import no.nav.data.etterlevelse.etterlevelse.EtterlevelseService;
import no.nav.data.etterlevelse.etterlevelse.domain.Etterlevelse;
import no.nav.data.etterlevelse.etterlevelse.domain.EtterlevelseStatus;
import no.nav.data.etterlevelse.etterlevelse.domain.SuksesskriterieStatus;
import no.nav.data.etterlevelse.etterlevelseDokumentasjon.EtterlevelseDokumentasjonService;
import no.nav.data.etterlevelse.etterlevelseDokumentasjon.domain.EtterlevelseDokumentasjon;
import no.nav.data.etterlevelse.etterlevelseDokumentasjon.domain.NomEnhet;
import no.nav.data.etterlevelse.etterlevelseDokumentasjon.domain.NomSeksjon;
import no.nav.data.etterlevelse.etterlevelseDokumentasjon.dto.EtterlevelseDokumentasjonResponse;
import no.nav.data.etterlevelse.krav.KravService;
import no.nav.data.etterlevelse.krav.domain.Krav;
import no.nav.data.etterlevelse.krav.domain.Suksesskriterie;
import no.nav.data.integration.team.dto.Resource;
import no.nav.data.integration.team.dto.TeamResponse;
import org.apache.poi.ss.SpreadsheetVersion;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.ss.util.AreaReference;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.ss.util.CellReference;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

import static no.nav.data.common.utils.StreamUtils.copyOf;

@Service
@RequiredArgsConstructor
@Slf4j
public class EtterlevelseToDoc {

    private static final List<String> HEADERS = List.of(
           "Etterlevelsesdokumentasjon id", "Tittel", "Status", "Antall suksesskriterier"
    );
    private static final List<String> METADATA_HEADERS = List.of(
            "Avdeling", "Organisering", "Risikoeier", "Team", "Personer", "Innhold sist endret"
    );
    private static final int MAX_TEXT_LENGTH = SpreadsheetVersion.EXCEL2007.getMaxTextLength();
    private static final int COLUMN_WIDTH_UNIT = 256;
    private static final float MAX_ROW_HEIGHT = 409;

    private final KravService kravService;
    private final EtterlevelseService etterlevelseService;
    private final EtterlevelseDokumentasjonService etterlevelseDokumentasjonService;

    private static CellStyle dateStyle(XSSFWorkbook workbook) {
        var style = workbook.createCellStyle();
        style.setDataFormat(workbook.createDataFormat().getFormat("dd-MM-yyyy hh:mm"));
        style.setVerticalAlignment(VerticalAlignment.TOP);
        return style;
    }

    private static void setText(Cell cell, String value, CellStyle style) {
        if (value == null) {
            return;
        }
        if (value.length() > MAX_TEXT_LENGTH) {
            int end = MAX_TEXT_LENGTH - 3;
            if (Character.isHighSurrogate(value.charAt(end - 1))) {
                end--;
            }
            value = value.substring(0, end) + "...";
        }
        cell.setCellValue(value);
        cell.setCellStyle(style);
    }

    private static int columnWidth(String header) {
        return switch (header) {
            case "Etterlevelsesdokumentasjon id" -> 38;
            case "Tittel" -> 42;
            case "Status" -> 24;
            case "Antall suksesskriterier" -> 17;
            case "Avdeling", "Risikoeier", "Team", "Personer" -> 32;
            case "Organisering" -> 48;
            default -> header.length() + 4;
        };
    }

    private static void fitWrappedRow(Row row) {
        int maxLines = 1;
        for (Cell cell : row) {
            if (cell.getCellType() != CellType.STRING || !cell.getCellStyle().getWrapText()) {
                continue;
            }
            int width = row.getSheet().getColumnWidth(cell.getColumnIndex()) / COLUMN_WIDTH_UNIT;
            int charsPerLine = Math.max(1, width * 4 / 5);
            int lines = 0;
            for (String line : cell.getStringCellValue().split("\\R", -1)) {
                int start = 0;
                while (line.length() - start > charsPerLine) {
                    int end = start + charsPerLine;
                    int wordBreak = line.lastIndexOf(' ', end);
                    start = wordBreak > start ? wordBreak + 1 : end;
                    lines++;
                }
                lines++;
            }
            maxLines = Math.max(maxLines, lines);
        }
        if (maxLines > 1) {
            row.setHeightInPoints(Math.min(MAX_ROW_HEIGHT, row.getSheet().getDefaultRowHeightInPoints() * maxLines + 3));
        }
    }

    public byte[] generateDocForEtterlevelse(UUID kravId) throws IOException {
        log.info("Generating excel doc for kravId {}", kravId);
        Krav krav = kravService.get(kravId);
        var docHeaders = new ArrayList<>(HEADERS);

        List<Suksesskriterie> suksesskriterier = Objects.requireNonNullElse(krav.getSuksesskriterier(), List.of());
        int antallSuksesskriterier = suksesskriterier.size();
        for (int nummer = 1; nummer <= antallSuksesskriterier; nummer++) {
            String kriterium = "Suksesskriterium " + nummer;
            docHeaders.add(kriterium + " av " + antallSuksesskriterier);
            docHeaders.add(kriterium + " status");
            docHeaders.add(kriterium + " begrunnelse");
        }

        docHeaders.addAll(METADATA_HEADERS);

        List<Etterlevelse> etterlevelser = etterlevelseService.getByKravNummer(krav.getKravNummer(), krav.getKravVersjon());

        try (var workbook = new XSSFWorkbook(); var output = new ByteArrayOutputStream()) {
            var sheet = workbook.createSheet("Etterlevelser");
            int headerRowIndex = 1;
            sheet.createFreezePane(0, headerRowIndex + 1);

            var titleFont = workbook.createFont();
            titleFont.setBold(true);
            titleFont.setFontHeightInPoints((short) 16);
            var titleStyle = workbook.createCellStyle();
            titleStyle.setFont(titleFont);
            var titleRow = sheet.createRow(0);
            titleRow.setHeightInPoints(24);
            setText(titleRow.createCell(0),"K" + krav.getKravNummer() + "." + krav.getKravVersjon() + " "  + krav.getNavn(), titleStyle);
            sheet.addMergedRegion(new CellRangeAddress(0, 0, 0, docHeaders.size() - 1));

            var headerFont = workbook.createFont();
            headerFont.setBold(true);
            var headerStyle = workbook.createCellStyle();
            headerStyle.setFont(headerFont);
            headerStyle.setWrapText(true);
            headerStyle.setVerticalAlignment(VerticalAlignment.TOP);
            var header = sheet.createRow(headerRowIndex);
            for (int i = 0; i < docHeaders.size(); i++) {
                String label = docHeaders.get(i);
                var cell = header.createCell(i);
                cell.setCellValue(label);
                cell.setCellStyle(headerStyle);
                sheet.setColumnWidth(i, columnWidth(label) * COLUMN_WIDTH_UNIT);
            }
            fitWrappedRow(header);

            var textStyle = workbook.createCellStyle();
            textStyle.setWrapText(true);
            textStyle.setVerticalAlignment(VerticalAlignment.TOP);
            var dateTimeStyle = dateStyle(workbook);

            int rowIndex = headerRowIndex;
            for (Etterlevelse etterlevelse : etterlevelser) {
                EtterlevelseDokumentasjon dokumentasjon = etterlevelseDokumentasjonService.get(etterlevelse.getEtterlevelseDokumentasjonId());
                EtterlevelseDokumentasjonResponse dokumentasjonResponse = EtterlevelseDokumentasjonResponse.buildFrom(dokumentasjon);
                String EtterlevelseDokumentasjonNavn = "E" + dokumentasjonResponse.getEtterlevelseNummer() + "." + dokumentasjonResponse.getEtterlevelseDokumentVersjon() + " " + dokumentasjonResponse.getTitle();

                var row = sheet.createRow(++rowIndex);
                row.createCell(0).setCellValue(String.valueOf(dokumentasjonResponse.getId()));
                setText(row.createCell(1), EtterlevelseDokumentasjonNavn, textStyle);
                setText(row.createCell(2), getEtterlevelseStatus(etterlevelse.getStatus()), textStyle);
                var antallCelle = row.createCell(3);
                antallCelle.setCellValue(antallSuksesskriterier);
                antallCelle.setCellStyle(textStyle);

                int columnIndex = 4;

                var begrunnelser = copyOf(etterlevelse.getSuksesskriterieBegrunnelser());
                for (var suksesskriterie : suksesskriterier) {
                    setText(row.createCell(columnIndex++), suksesskriterie.getNavn(), textStyle);
                    var statusCell = row.createCell(columnIndex++);
                    var begrunnelseCell = row.createCell(columnIndex++);
                    var begrunnelse = begrunnelser.stream()
                            .filter(b -> b.getSuksesskriterieId() == suksesskriterie.getId())
                            .findFirst();
                    if (begrunnelse.isPresent()) {
                        setText(statusCell, getSuksesskriterieStatus(begrunnelse.get().getSuksesskriterieStatus()), textStyle);
                        setText(begrunnelseCell, suksesskriterie.isBehovForBegrunnelse()
                                ? begrunnelse.get().getBegrunnelse() : "Ikke behov for begrunnelse", textStyle);
                    }
                }

                var nom = dokumentasjonResponse.getNomOrganisering();
                setText(row.createCell(columnIndex++), nom == null ? "Ingen Avdeling Satt" : nom.getAvdelingNavn(), textStyle);
                var organisering = "";

                if (nom != null && Boolean.TRUE.equals(nom.getForEtterlevelseILinje())) {
                    var linjer = nom.getLinjer() == null ? List.<String>of() : nom.getLinjer().stream().map(NomEnhet::getNomEnhetName).toList();
                    organisering = "Linjer: \n";
                    organisering += String.join(", ", linjer);

                    if (nom.getLinjeEnheter() != null && !nom.getLinjeEnheter().isEmpty()) {
                        var linjeEnheter = nom.getLinjeEnheter().stream().map(NomEnhet::getNomEnhetName).toList();
                        organisering += "\nLinje Enheter: \n";
                        organisering += String.join(", ", linjeEnheter);

                        if (nom.getLokalEnheter() != null && !nom.getLokalEnheter().isEmpty()) {
                            var lokalEnheter = nom.getLokalEnheter().stream().map(NomEnhet::getNomEnhetName).toList();
                            organisering += "\nLokal Enheter: \n";
                            organisering += String.join(", ", lokalEnheter);
                        }
                    }

                    if(nom.getLinjeFylker() != null && !nom.getLinjeFylker().isEmpty()) {
                        var linjeFylker = nom.getLinjeFylker().stream().map(NomEnhet::getNomEnhetName).toList();
                        organisering += "\nLinje Fylker: \n";
                        organisering += String.join(", ", linjeFylker);

                        if (nom.getFylkeKontorer() != null && !nom.getFylkeKontorer().isEmpty()) {
                            var fylkeKontorer = nom.getFylkeKontorer().stream().map(NomEnhet::getNomEnhetName).toList();
                            organisering += "\nNav Kontorer: \n";
                            organisering += String.join(", ", fylkeKontorer);
                        }
                    }

                } else if (nom != null) {
                    var seksjoner = nom.getSeksjoner() == null ? List.<String>of()
                            : nom.getSeksjoner().stream().map(NomSeksjon::getNomSeksjonName).toList();
                    organisering = "Seksjoner: \n";
                    organisering += String.join(", ", seksjoner);

                    if (nom.getEnheter() != null && !nom.getEnheter().isEmpty()) {
                        var enheter = nom.getEnheter().stream().map(NomEnhet::getNomEnhetName).toList();
                        organisering += "\nEnheter: \n";
                        organisering += String.join(", ", enheter);
                    }
                }


                setText(row.createCell(columnIndex++), organisering, textStyle);
                var risikoeiere = copyOf(etterlevelseDokumentasjonService.getResourcesData(dokumentasjonResponse.getRisikoeiere()));
                var teams = copyOf(etterlevelseDokumentasjonService.getTeamsData(dokumentasjonResponse.getTeams()));
                var resources = copyOf(etterlevelseDokumentasjonService.getResourcesData(dokumentasjonResponse.getResources()));
                setText(row.createCell(columnIndex++), String.join("\n", risikoeiere.stream().map(Resource::getFullName).toList()), textStyle);
                setText(row.createCell(columnIndex++), String.join("\n", teams.stream().map(TeamResponse::getName).toList()), textStyle);
                setText(row.createCell(columnIndex++), String.join("\n", resources.stream().map(Resource::getFullName).toList()), textStyle);
                var endretCelle = row.createCell(columnIndex);

                endretCelle.setCellValue(etterlevelse.getLastModifiedDate());
                endretCelle.setCellStyle(dateTimeStyle);
                fitWrappedRow(row);
            }

            if (rowIndex > headerRowIndex) {
                var area = new AreaReference(new CellReference(headerRowIndex, 0),
                        new CellReference(rowIndex, docHeaders.size() - 1), SpreadsheetVersion.EXCEL2007);
                var table = sheet.createTable(area);
                table.setName("Etterlevelser");
                table.setDisplayName("Etterlevelser");
                table.setStyleName("TableStyleMedium2");
                table.getCTTable().getTableStyleInfo().setShowRowStripes(true);
                table.getCTTable().addNewAutoFilter().setRef(area.formatAsString());
            }

            workbook.write(output);
            return output.toByteArray();
        }
    }

    private String getEtterlevelseStatus(EtterlevelseStatus status) {
        if (status == null) {
            return null;
        }
        switch (status) {
            case UNDER_REDIGERING:
                return "Under arbeid";
            case IKKE_PAABEGYNT:
                return "Ikke påbegynt";
            case FERDIG:
                return "Under arbeid";
            case OPPFYLLES_SENERE:
                return "Oppfylles senere";
            case IKKE_RELEVANT:
                return "Ikke relevant";
            case FERDIG_DOKUMENTERT:
                return "Ferdig dokumentert";
            case IKKE_RELEVANT_FERDIG_DOKUMENTERT:
                return "Ikke relevant";
            default:
                return "Other";
        }
    }

    private String getSuksesskriterieStatus(SuksesskriterieStatus status) {
        if (status == null) {
            return "Ikke påbegynt";
        }
        switch (status) {
            case UNDER_ARBEID:
                return "Under arbeid";
            case OPPFYLT:
                return "Oppfylt";
            case IKKE_RELEVANT:
                return "Ikke relevant";
            case IKKE_OPPFYLT:
                return "Ikke oppfylt";
            default:
                return "Ikke påbegynt";
        }
    }
}