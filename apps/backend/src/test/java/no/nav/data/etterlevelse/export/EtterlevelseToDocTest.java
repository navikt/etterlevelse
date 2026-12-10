package no.nav.data.etterlevelse.export;

import no.nav.data.etterlevelse.etterlevelse.EtterlevelseService;
import no.nav.data.etterlevelse.etterlevelse.domain.Etterlevelse;
import no.nav.data.etterlevelse.etterlevelse.domain.EtterlevelseStatus;
import no.nav.data.etterlevelse.etterlevelse.domain.SuksesskriterieBegrunnelse;
import no.nav.data.etterlevelse.etterlevelse.domain.SuksesskriterieStatus;
import no.nav.data.etterlevelse.etterlevelseDokumentasjon.EtterlevelseDokumentasjonService;
import no.nav.data.etterlevelse.etterlevelseDokumentasjon.domain.EtterlevelseDokumentasjon;
import no.nav.data.etterlevelse.etterlevelseDokumentasjon.domain.NomOrganisering;
import no.nav.data.etterlevelse.etterlevelseDokumentasjon.domain.NomSeksjon;
import no.nav.data.etterlevelse.krav.KravService;
import no.nav.data.etterlevelse.krav.domain.Krav;
import no.nav.data.etterlevelse.krav.domain.Suksesskriterie;
import no.nav.data.integration.team.dto.Resource;
import no.nav.data.integration.team.dto.TeamResponse;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class EtterlevelseToDocTest {

    private static final String DOKUMENTASJONSTITTEL = "En lang tittel for etterlevelsesdokumentasjon som skal "
            + "fordeles over flere linjer slik at hele tittelen er synlig i Excel";

    private final UUID kravId = UUID.randomUUID();
    private final KravService kravService = mock(KravService.class);
    private final EtterlevelseService etterlevelseService = mock(EtterlevelseService.class);
    private final EtterlevelseDokumentasjonService dokumentasjonService = mock(EtterlevelseDokumentasjonService.class);
    private final EtterlevelseToDoc exporter = new EtterlevelseToDoc(kravService, etterlevelseService, dokumentasjonService);

    private static Etterlevelse etterlevelse() {
        return Etterlevelse.builder()
                .etterlevelseDokumentasjonId(UUID.randomUUID())
                .kravNummer(42)
                .kravVersjon(3)
                .build();
    }

    @Test
    void exportsMetadataAfterAllCriteriaEvenWhenAnAnswerIsMissing() throws IOException {
        var first = etterlevelse();
        first.setStatus(EtterlevelseStatus.FERDIG_DOKUMENTERT);
        first.setSuksesskriterieBegrunnelser(List.of(SuksesskriterieBegrunnelse.builder()
                .suksesskriterieId(20).suksesskriterieStatus(SuksesskriterieStatus.OPPFYLT).begrunnelse("=1+1").build()));
        first.setEndretInnholdDato(LocalDateTime.of(2026, 12, 9, 14, 30));
        var lastModifiedDate = LocalDateTime.of(2026, 12, 10, 10, 15);
        first.setLastModifiedDate(lastModifiedDate);
        var second = etterlevelse();
        var criteria = List.of(Suksesskriterie.builder().id(10).navn("Første").build(),
                Suksesskriterie.builder().id(20).navn("Andre").build());

        try (var workbook = export(List.of(first, second), criteria)) {
            var sheet = workbook.getSheet("Etterlevelser");
            assertThat(sheet.getPhysicalNumberOfRows()).isEqualTo(4);
            var title = sheet.getRow(0).getCell(0);
            assertThat(title.getStringCellValue()).isEqualTo("K42.3 Kravnavn");
            assertThat(workbook.getFontAt(title.getCellStyle().getFontIndex()).getBold()).isTrue();
            assertThat(sheet.getMergedRegion(0).formatAsString()).isEqualTo("A1:P1");
            assertThat(sheet.getPaneInformation().isFreezePane()).isTrue();
            assertThat(sheet.getPaneInformation().getHorizontalSplitPosition()).isEqualTo((short) 2);
            assertThat(sheet.getTables()).hasSize(1);
            var table = sheet.getTables().getFirst();
            assertThat(table.getCTTable().getRef()).isEqualTo("A2:P4");
            assertThat(table.getCTTable().getAutoFilter().getRef()).isEqualTo("A2:P4");
            assertThat(sheet.getRow(1).getCell(10).getStringCellValue()).isEqualTo("Avdeling");
            assertThat(sheet.getRow(1).getCell(15).getStringCellValue()).isEqualTo("Innhold sist endret");

            var row = sheet.getRow(2);
            assertThat(row.getCell(0).getStringCellValue()).isEqualTo(first.getEtterlevelseDokumentasjonId().toString());
            assertThat(row.getCell(1).getStringCellValue()).isEqualTo("E42.1 " + DOKUMENTASJONSTITTEL);
            assertThat(row.getCell(2).getStringCellValue()).isEqualTo("Ferdig dokumentert");
            assertThat(row.getCell(3).getNumericCellValue()).isEqualTo(2);
            assertThat(row.getCell(4).getStringCellValue()).isEqualTo("Første");
            assertThat(row.getCell(5).getCellType()).isEqualTo(CellType.BLANK);
            assertThat(row.getCell(6).getCellType()).isEqualTo(CellType.BLANK);
            assertThat(row.getCell(7).getStringCellValue()).isEqualTo("Andre");
            assertThat(row.getCell(8).getStringCellValue()).isEqualTo("Oppfylt");
            assertThat(row.getCell(9).getCellType()).isEqualTo(CellType.STRING);
            assertThat(row.getCell(9).getStringCellValue()).isEqualTo("=1+1");
            assertThat(row.getCell(10).getStringCellValue()).isEqualTo("Avdeling A");
            assertThat(row.getCell(11).getStringCellValue()).isEqualTo("Seksjoner: \nSeksjon B");
            assertThat(row.getCell(12).getStringCellValue()).isEqualTo("Risikoeier A");
            assertThat(row.getCell(13).getStringCellValue()).isEqualTo("Team B");
            assertThat(row.getCell(14).getStringCellValue()).isEqualTo("Person C");
            assertThat(DateUtil.isCellDateFormatted(row.getCell(15))).isTrue();
            assertThat(row.getCell(15).getLocalDateTimeCellValue()).isEqualTo(lastModifiedDate);
            for (int column : List.of(3, 8, 15)) {
                assertThat(sheet.getRow(1).getCell(column).getCellStyle().getVerticalAlignment()).isEqualTo(VerticalAlignment.TOP);
                assertThat(row.getCell(column).getCellStyle().getVerticalAlignment()).isEqualTo(VerticalAlignment.TOP);
            }

            assertThat(sheet.getRow(3).getCell(10).getStringCellValue()).isEqualTo("Avdeling A");
        }
    }

    @Test
    void wrapsLongValuesAndSizesColumnsForReadability() throws IOException {
        var etterlevelse = etterlevelse();
        etterlevelse.setStatus(EtterlevelseStatus.FERDIG_DOKUMENTERT);
        try (var workbook = export(List.of(etterlevelse), List.of())) {
            var sheet = workbook.getSheet("Etterlevelser");
            var header = sheet.getRow(1);
            var row = sheet.getRow(2);
            assertThat(row.getCell(1).getCellStyle().getWrapText()).isTrue();
            assertThat(row.getCell(1).getStringCellValue()).isEqualTo("E42.1 " + DOKUMENTASJONSTITTEL);
            assertThat(row.getHeightInPoints()).isGreaterThanOrEqualTo(3 * sheet.getDefaultRowHeightInPoints());
            assertThat(row.getCell(2).getCellStyle().getWrapText()).isTrue();
            assertThat(sheet.getColumnWidth(2)).isGreaterThanOrEqualTo(24 * 256);
            assertThat(sheet.getColumnWidth(3)).isLessThanOrEqualTo(17 * 256);
            assertThat(header.getCell(3).getCellStyle().getWrapText()).isTrue();
            assertThat(header.getHeightInPoints()).isGreaterThan(sheet.getDefaultRowHeightInPoints());
            assertThat(row.getCell(3).getNumericCellValue()).isZero();
            for (int column = 4; column <= 8; column++) {
                assertThat(sheet.getColumnWidth(column)).isGreaterThanOrEqualTo(32 * 256);
                assertThat(row.getCell(column).getCellStyle().getWrapText()).isTrue();
            }
            assertThat(sheet.getColumnWidth(5)).isGreaterThanOrEqualTo(48 * 256);
        }
    }

    @Test
    void exportsMetadataImmediatelyAfterBaseColumnsWhenThereAreNoCriteria() throws IOException {
        try (var workbook = export(List.of(etterlevelse()), null)) {
            var sheet = workbook.getSheet("Etterlevelser");
            assertThat(sheet.getRow(1).getCell(4).getStringCellValue()).isEqualTo("Avdeling");
            assertThat(sheet.getRow(2).getCell(4).getStringCellValue()).isEqualTo("Avdeling A");
            assertThat(sheet.getTables().getFirst().getCTTable().getRef()).isEqualTo("A2:J3");
        }
    }

    @Test
    void exportsKravNameAndHeadersWhenNoEtterlevelserExist() throws IOException {
        try (var workbook = export(List.of(), List.of())) {
            var sheet = workbook.getSheet("Etterlevelser");
            assertThat(sheet.getPhysicalNumberOfRows()).isEqualTo(2);
            assertThat(sheet.getRow(0).getCell(0).getStringCellValue()).isEqualTo("K42.3 Kravnavn");
            assertThat(sheet.getMergedRegion(0).formatAsString()).isEqualTo("A1:J1");
            assertThat(sheet.getRow(1).getPhysicalNumberOfCells()).isEqualTo(10);
            assertThat(sheet.getTables()).isEmpty();
        }
    }

    private XSSFWorkbook export(List<Etterlevelse> etterlevelser, List<Suksesskriterie> criteria) throws IOException {
        var krav = new Krav();
        krav.setKravNummer(42);
        krav.setKravVersjon(3);
        krav.getData().setNavn("Kravnavn");
        krav.getData().setSuksesskriterier(criteria);
        when(kravService.get(kravId)).thenReturn(krav);
        when(etterlevelseService.getByKravNummer(42, 3)).thenReturn(etterlevelser);
        when(dokumentasjonService.getResourcesData(List.of("eier-id")))
                .thenReturn(List.of(Resource.builder().fullName("Risikoeier A").build()));
        when(dokumentasjonService.getTeamsData(List.of("team-id")))
                .thenReturn(List.of(TeamResponse.builder().name("Team B").build()));
        when(dokumentasjonService.getResourcesData(List.of("person-id")))
                .thenReturn(List.of(Resource.builder().fullName("Person C").build()));
        for (var etterlevelse : etterlevelser) {
            var dokumentasjon = new EtterlevelseDokumentasjon();
            dokumentasjon.setId(etterlevelse.getEtterlevelseDokumentasjonId());
            var data = dokumentasjon.getEtterlevelseDokumentasjonData();
            data.setEtterlevelseNummer(42);
            data.setTitle(DOKUMENTASJONSTITTEL);
            data.setNomOrganisering(NomOrganisering.builder().avdelingNavn("Avdeling A")
                    .seksjoner(List.of(NomSeksjon.builder().nomSeksjonName("Seksjon B").build())).build());
            data.setRisikoeiere(List.of("eier-id"));
            data.setTeams(List.of("team-id"));
            data.setResources(List.of("person-id"));
            when(dokumentasjonService.get(dokumentasjon.getId())).thenReturn(dokumentasjon);
        }
        return new XSSFWorkbook(new ByteArrayInputStream(exporter.generateDocForEtterlevelse(kravId)));
    }
}
