const RETENTION_PROPERTIES = [
  ['539972581', 'Sunny Homepage'],
  ['557126938', 'World Book Ranking'],
  ['558335978', 'World Movie Trailer Web'],
  ['565230118', 'Swish'],
  ['538786632', 'WMT Mobile | v2'],
  ['567648170', 'Meowscape']
];
const RETENTION_DAYS = ['0001', '0007', '0014'];
const MISSING_RETENTION = '\u2014';

function getAuthType() {
  const cc = DataStudioApp.createCommunityConnector();
  // Apps Script handles Google authorization through the manifest's read-only scope.
  return cc.newAuthTypeResponse().setAuthType(cc.AuthType.NONE).build();
}

function isAdminUser() {
  return false;
}

function getConfig() {
  const cc = DataStudioApp.createCommunityConnector();
  return cc.getConfig().setDateRangeRequired(true).build();
}

function getRetentionFields_(cc) {
  const fields = cc.getFields();
  const type = cc.FieldType;
  fields.newDimension().setId('property').setName('Property').setType(type.TEXT);
  fields.newDimension().setId('property_order').setName('Property order').setType(type.NUMBER);
  fields.newDimension().setId('cohort_users').setName('Cohort users').setType(type.TEXT);
  fields.newDimension().setId('d1').setName('D1').setType(type.TEXT);
  fields.newDimension().setId('d7').setName('D7').setType(type.TEXT);
  fields.newDimension().setId('d14').setName('D14').setType(type.TEXT);
  fields.newDimension().setId('cohort_period').setName('First-use cohort dates').setType(type.TEXT);
  fields.newDimension().setId('date_range_anchor').setName('Date range anchor').setType(type.YEAR_MONTH_DAY);
  fields.newDimension().setId('status').setName('Observation status').setType(type.TEXT);
  return fields;
}

function getSchema() {
  return {schema: getRetentionFields_(DataStudioApp.createCommunityConnector()).build()};
}

function isoDayNumber_(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) throw new Error('Invalid date range');
  const millis = Date.parse(iso + 'T00:00:00Z');
  if (!Number.isFinite(millis) || new Date(millis).toISOString().slice(0, 10) !== iso) {
    throw new Error('Invalid date range');
  }
  return millis / 86400000;
}

function cohortWindow_(dateRange, now) {
  const start = isoDayNumber_(dateRange.startDate);
  const end = isoDayNumber_(dateRange.endDate);
  if (start > end) throw new Error('Reversed date range');

  // Use one cutoff for all six properties, including the property on fixed UTC-05.
  const localDays = ['America/Toronto', 'Etc/GMT+5'].map(zone =>
    isoDayNumber_(Utilities.formatDate(now, zone, 'yyyy-MM-dd')));
  const matureEnd = Math.min(end, Math.min(...localDays) - 15);
  return {
    start: dateRange.startDate,
    end: matureEnd < start ? null : new Date(matureEnd * 86400000).toISOString().slice(0, 10),
    anchor: dateRange.endDate.replace(/-/g, '')
  };
}

function fetchRetention_(propertyId, window) {
  if (!window.end) return {status: 'No mature cohort', total: null, rates: [null, null, null]};

  const response = AnalyticsData.Properties.runReport({
    dimensions: [{name: 'cohort'}, {name: 'cohortNthDay'}],
    metrics: [{name: 'cohortTotalUsers'}, {name: 'cohortActiveUsers'}],
    dimensionFilter: {filter: {
      fieldName: 'cohortNthDay',
      inListFilter: {values: ['0000', ...RETENTION_DAYS]}
    }},
    cohortSpec: {
      cohorts: [{name: 'mature', dimension: 'firstSessionDate',
        dateRange: {startDate: window.start, endDate: window.end}}],
      cohortsRange: {granularity: 'DAILY', startOffset: 0, endOffset: 14}
    },
    keepEmptyRows: true
  }, 'properties/' + propertyId);

  const metadata = response.metadata || {};
  if (metadata.subjectToThresholding || metadata.samplingMetadatas?.length || metadata.dataLossFromOtherRow) {
    return {status: 'GA4 data limited', total: null, rates: [null, null, null]};
  }

  const rows = response.rows || [];
  if (!rows.length) return {status: 'No GA4 observations', total: null, rates: [null, null, null]};
  if (Number(response.rowCount) !== rows.length ||
      response.dimensionHeaders.map(h => h.name).join(',') !== 'cohort,cohortNthDay' ||
      response.metricHeaders.map(h => h.name).join(',') !== 'cohortTotalUsers,cohortActiveUsers') {
    throw new Error('Unexpected GA4 response structure');
  }

  const days = new Map();
  for (const row of rows) {
    const [cohort, day] = row.dimensionValues.map(v => v.value);
    const [total, active] = row.metricValues.map(v => Number(v.value));
    if (cohort !== 'mature' || !['0000', ...RETENTION_DAYS].includes(day) || days.has(day) ||
        !Number.isSafeInteger(total) || !Number.isSafeInteger(active) || total < 0 || active < 0 || active > total) {
      throw new Error('Invalid GA4 cohort row');
    }
    days.set(day, {total, active});
  }
  const baseline = days.get('0000');
  if (!baseline || [...days.values()].some(row => row.total !== baseline.total)) {
    throw new Error('GA4 cohort denominators do not match');
  }
  const rates = RETENTION_DAYS.map(day => days.has(day) && baseline.total > 0
    ? days.get(day).active / baseline.total : null);
  return {
    status: rates.every(rate => rate !== null) ? 'Complete' : 'Observation not returned',
    total: baseline.total || null,
    rates
  };
}

function getData(request) {
  const cc = DataStudioApp.createCommunityConnector();
  const fields = getRetentionFields_(cc).forIds(request.fields.map(field => field.name));
  let window;
  try {
    window = cohortWindow_(request.dateRange || {}, new Date());
  } catch (error) {
    cc.newUserError().setText('Select a valid cohort date range.').throwException();
  }
  const rows = RETENTION_PROPERTIES.map(([id, name], index) => {
    let result;
    try {
      result = fetchRetention_(id, window);
    } catch (error) {
      cc.newUserError().setText('GA4 cohort query failed for ' + name + '. Check access or try again.')
        .setDebugText(String(error)).throwException();
    }
    const rates = result.rates.map(rate => rate === null ? MISSING_RETENTION
      : (100 * rate).toFixed(1).replace(/\.0$/, '') + '%');
    const values = {
      property: name, property_order: index + 1,
      cohort_users: result.total === null ? MISSING_RETENTION : String(result.total),
      d1: rates[0], d7: rates[1], d14: rates[2],
      cohort_period: window.end ? window.start + ' to ' + window.end : MISSING_RETENTION,
      date_range_anchor: window.anchor, status: result.status
    };
    return {values: fields.asArray().map(field => values[field.getId()])};
  });
  return {schema: fields.build(), rows, filtersApplied: false};
}
