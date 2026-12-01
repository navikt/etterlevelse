package no.nav.data.integration.ardoq;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import no.nav.data.integration.ardoq.domain.ArdoqExportEtterlevelseDokumentField;
import no.nav.data.integration.ardoq.domain.ArdoqSystemRelationField;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@ConditionalOnProperty(name = "etterlev.security.env", havingValue = "prod-gcp")
@RequiredArgsConstructor
@Slf4j
public class ArdoqSchedulerService {
    private final ArdoqExportService ardoqExportService;


    @SchedulerLock(name = "sendEtterlevelseDokumentRepportToArdoq")
    @Scheduled(cron = "0 0 7 * * *")
    public void sendEtterlevelseDokumentRepportToArdoq() {
        log.info("Exporting etterlevelses document for ardoq");
        List<ArdoqExportEtterlevelseDokumentField> edocs= ardoqExportService.getEtterlevelseDocData();
        log.info("Successfully created export data");
        log.info("Sending export data to ardoq");
        ardoqExportService.ardoqExportEtterlevelseDokumentData(edocs);
    }

    @SchedulerLock(name = "sendArdoqSystemRelationDataToArdoq")
    @Scheduled(cron = "0 0 7 * * *")
    public void sendArdoqSystemRelationDataToArdoq() {
        log.info("Exporting ardoq with etterlevelses document relations");
        List<ArdoqSystemRelationField> systems = ardoqExportService.getArdoqSystemEtterlevelseDocRelationData();
        log.info("Successfully created export data");
        log.info("Sending export data to ardoq");
        ardoqExportService.ardoqExportSystemRelationData(systems);
    }
}
