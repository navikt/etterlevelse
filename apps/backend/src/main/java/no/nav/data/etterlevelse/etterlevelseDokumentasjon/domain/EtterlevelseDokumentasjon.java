package no.nav.data.etterlevelse.etterlevelseDokumentasjon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import no.nav.data.common.auditing.domain.Auditable;
import no.nav.data.etterlevelse.codelist.CodelistService;
import no.nav.data.etterlevelse.codelist.codeusage.dto.InstanceId;
import no.nav.data.etterlevelse.codelist.domain.ListName;
import no.nav.data.etterlevelse.codelist.dto.CodelistResponse;
import no.nav.data.etterlevelse.varsel.domain.Varslingsadresse;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.List;
import java.util.UUID;


@Data
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true, callSuper = false) // Basert kun på id
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "ETTERLEVELSE_DOKUMENTASJON")
public class EtterlevelseDokumentasjon extends Auditable  {

    @Id
    @EqualsAndHashCode.Include
    @Builder.Default
    @Column(name = "ID")
    private UUID id = UUID.randomUUID();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "DATA", nullable = false)
    @Builder.Default
    private EtterlevelseDokumentasjonData etterlevelseDokumentasjonData = new EtterlevelseDokumentasjonData();
    
    public List<CodelistResponse> relevantForAsCodes() {
        return CodelistService.getCodelistResponseList(ListName.RELEVANS, etterlevelseDokumentasjonData.getRelevantFor());
    }

    public InstanceId convertToInstanceId() {
        return new InstanceId(id.toString(), etterlevelseDokumentasjonData.getTitle(), "E" + etterlevelseDokumentasjonData.getEtterlevelseNummer());
    }

    // The rest is just boilerplate to delegate some getters and setters to data
    
    public int getEtterlevelseNummer() {
        return etterlevelseDokumentasjonData.getEtterlevelseNummer();
    }

    public int getEtterlevelseDokumentVersjon() {
        return etterlevelseDokumentasjonData.getEtterlevelseDokumentVersjon();
    }

    public void setEtterlevelseNummer(int nextEtterlevelseDokumentasjonNummer) {
        etterlevelseDokumentasjonData.setEtterlevelseNummer(nextEtterlevelseDokumentasjonNummer);
    }

    public String getTitle() {
        return etterlevelseDokumentasjonData.getTitle();
    }

    public boolean isForGjenbruk() {
        return etterlevelseDokumentasjonData.isForGjenbruk();
    }

    public List<String> getPrioritertKravNummer() {
        return etterlevelseDokumentasjonData.getPrioritertKravNummer();
    }

    public void setPrioritertKravNummer(List<String> prioritertKravNummer) {
        etterlevelseDokumentasjonData.setPrioritertKravNummer(prioritertKravNummer);
    }

    public List<String> getBehandlingIds() {
        return etterlevelseDokumentasjonData.getBehandlingIds();
    }

    public String getAvdeling() {
        NomOrganisering nomOrganisering = etterlevelseDokumentasjonData.getNomOrganisering();
        return nomOrganisering != null ? nomOrganisering.getAvdelingNavn() : null;
    }

    public List<String> getResources() {
        return etterlevelseDokumentasjonData.getResources();
    }

    public List<String> getTeams() {
        return etterlevelseDokumentasjonData.getTeams();
    }

    public List<Varslingsadresse> getVarslingsadresser() {
        return etterlevelseDokumentasjonData.getVarslingsadresser();
    }

    public boolean isTilgjengeligForGjenbruk() {
        return etterlevelseDokumentasjonData.isTilgjengeligForGjenbruk();
    }

    public List<String> getRelevantFor() {
        return etterlevelseDokumentasjonData.getRelevantFor();
    }

    public boolean isKravRelevant(List<String> kravRelevansFor) {
        return kravRelevansFor.isEmpty() || kravRelevansFor.stream().anyMatch(getRelevantFor()::contains);
    }

}
