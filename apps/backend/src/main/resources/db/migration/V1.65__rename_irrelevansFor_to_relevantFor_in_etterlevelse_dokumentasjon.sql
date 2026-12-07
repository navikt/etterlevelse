UPDATE ETTERLEVELSE_DOKUMENTASJON ed
SET DATA = (ed.DATA - 'irrelevansFor') || jsonb_build_object(
        'relevantFor',
        coalesce((SELECT jsonb_agg(c.CODE ORDER BY c.CODE)
                  FROM CODELIST c
                  WHERE c.LIST_NAME = 'RELEVANS'
                    AND NOT (CASE
                                 WHEN jsonb_typeof(ed.DATA -> 'irrelevansFor') = 'array' THEN ed.DATA -> 'irrelevansFor'
                                 ELSE '[]'::jsonb
                             END) ? c.CODE), '[]'::jsonb)
                                           );
