/* ============================================================
   EVENTS
   ============================================================
   The calendar reads the Google Sheet below, so edit events there:
   https://docs.google.com/spreadsheets/d/1BBaqKdu8yWLBfPvoFZL_DKzqxyT3NmYxRgdq_4s3PKA/edit
   The sheet must be shared as "Anyone with the link: Viewer".

   The EVENTS list further down is only a backup. Visitors see it when
   the sheet can't be reached.
   ============================================================ */
const EVENTS_SHEET = '1BBaqKdu8yWLBfPvoFZL_DKzqxyT3NmYxRgdq_4s3PKA';

/* ---- Backup list ----
   Copy a block, change the details, save. Order doesn't matter.

   type:   'poway' | 'pickup' | 'clinic' | 'valkyries' | 'community'
           ('community' = women's hockey events by other groups)
   title:  name of the event
   date:   'YYYY-MM-DD'
   Optional:
   end:    last day of a multi-day event, 'YYYY-MM-DD'
   time:   start time in San Diego, 24-hour clock: '21:20' is 9:20pm
   repeat: 'weekly' repeats on the same weekday from "date" on
   until:  last date of a weekly event, 'YYYY-MM-DD'
   skip:   weekly dates that are off, e.g. ['2027-11-25']
   place:  where it is
   note:   one short line
   link:   web address for details or tickets
*/
const EVENTS = [
  /* ---- Our events ---- */
  { type: 'poway', title: 'Poway Women’s League', date: '2027-01-05', time: '21:15', repeat: 'weekly', until: '2027-03-31', skip: ['2027-01-26'],
    place: 'The Rinks - Poway Ice', note: 'All skill levels.' },
  { type: 'pickup', title: 'UTC Women’s Pickup', date: '2027-01-07', time: '21:20', repeat: 'weekly', skip: [],
    place: 'UTC Ice Sports Center', note: '$35 to play, or $100 a month for unlimited games.' },

  { type: 'valkyries', title: 'Valkyries Season Starts', date: '2027-01-22', place: 'The Rinks - Poway Ice', note: '15 games in 15 weeks.' },
  { type: 'community', title: 'Gulls Game Night', date: '2027-01-26', time: '19:00', place: 'Pechanga Arena, San Diego', note: 'We’re going as a group! San Diego Gulls vs Bakersfield Condors.', link: 'https://www.axs.com/events/1583506/san-diego-gulls-vs-bakersfield-condors-tickets?skin=sdgulls' },

  /* ---- Women's hockey events by others ----
     PWHL San Jose home games: https://www.oursportscentral.com/services/releases/pwhl-san-jose-announce-2026-27-regular-season-schedule/n-6418355 */
  { type: 'community', title: 'PWHL: Boston at San Jose', date: '2026-12-30', time: '19:00', place: 'SAP Center, San Jose', link: 'https://www.thepwhl.com/tickets' },
  { type: 'community', title: 'PWHL: Las Vegas at San Jose', date: '2027-01-13', time: '19:00', place: 'SAP Center, San Jose', link: 'https://www.thepwhl.com/tickets' },
  { type: 'community', title: 'PWHL: Montréal at San Jose', date: '2027-01-16', time: '16:00', place: 'SAP Center, San Jose', link: 'https://www.thepwhl.com/tickets' },
  { type: 'community', title: 'PWHL: Hamilton at San Jose', date: '2027-01-19', time: '19:00', place: 'SAP Center, San Jose', link: 'https://www.thepwhl.com/tickets' },
  { type: 'community', title: 'PWHL: Toronto at San Jose', date: '2027-01-22', time: '19:00', place: 'SAP Center, San Jose', link: 'https://www.thepwhl.com/tickets' },
  { type: 'community', title: 'PWHL: Ottawa at San Jose', date: '2027-02-17', time: '19:00', place: 'SAP Center, San Jose', link: 'https://www.thepwhl.com/tickets' },
  { type: 'community', title: 'PWHL in Los Angeles: Montréal vs Boston', date: '2027-02-20', time: '12:00', place: 'Crypto.com Arena, Los Angeles', note: 'We’re going as a group! PWHL Takeover Tour.', link: 'https://www.cryptoarena.com/events/detail/pwhl27' },
  { type: 'community', title: 'PWHL: Detroit at San Jose', date: '2027-02-21', time: '16:00', place: 'SAP Center, San Jose', link: 'https://www.thepwhl.com/tickets' },
  { type: 'community', title: 'PWHL All-Star event', date: '2027-03-07', place: 'Scotiabank Arena, Toronto', link: 'https://www.thepwhl.com/' },
  { type: 'community', title: 'PWHL: Minnesota at San Jose', date: '2027-03-18', time: '19:00', place: 'SAP Center, San Jose', link: 'https://www.thepwhl.com/tickets' },
  { type: 'community', title: 'PWHL: Detroit at San Jose', date: '2027-03-25', time: '19:00', place: 'SAP Center, San Jose', link: 'https://www.thepwhl.com/tickets' },
  { type: 'community', title: 'PWHL: Vancouver at San Jose', date: '2027-04-09', time: '19:00', place: 'SAP Center, San Jose', link: 'https://www.thepwhl.com/tickets' },
  { type: 'community', title: 'Women’s World Championship', date: '2027-11-03', end: '2027-11-14', place: 'Centre Vidéotron, Québec City', link: 'https://video.hockeycanada.ca/en-ca/team-canada/women/national/2027-28/tickets' },
];
