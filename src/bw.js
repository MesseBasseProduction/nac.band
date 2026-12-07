import { Color, Solver } from './js/FilterGenerator.js';
import './bw.scss';


const APP_VERSION = '2.0.0';
const APP_NAME = 'nac.band';
const DEBUG = (window.location.href.indexOf('?debug') > -1) ? true : false;


/**
 * @class
 * @constructor
 * @public
**/
class BW {


  /**
   * @summary The MesseMap main component
   * @author Arthur Beaulieu
   * @since December 2026
   * @copyright © Messe Basse Production 2026
   * @description
   * <blockquote>
   * The BandWebsite main JavaScript component, which handles
   * all pages and interaction with the website
   * </blockquote>
   * @param {Object} [options={}] - Incoming optionnal option, containing an apiUrl if any
   **/
  constructor(options = {}) {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW constructor\n`, options); }

    /** The website language to be applied, must be compliant to ISO 3166-1 alpha-2
     * @type {String}
     * @private */
    this._lang = '';
    /** All nls keys translated in the proper language
     * @type {Object}
     * @private */
    this._nls = null;
    /** The optional API url to call to retrieve band data
     * @type {String}
     * @private */
    this._apiUrl = options.apiUrl || 'assets/json/band.json';
    /** The base url to build assets' retrival
     * @type {String}
     * @private */
    this._baseUrl = (this._apiUrl.indexOf('assets') !== -1) ? './' : this._apiUrl;
    /** Band information to all fill pages
     * @type {Object}
     * @private */
    this._band = null;
    /** Pages custom scrollbar
     * @type {Object}
     * @private */
    this._mainScroll = null;

    this._fetchLanguage()
      .then(this._fetchInformation.bind(this))
      .then(this._validateInformation.bind(this))
      .then(this._initSharedElements.bind(this))
      .then(this._buildPage.bind(this))
      .then(this._listenEvents.bind(this))
      .catch(err => {
        console.error(`${APP_NAME} v${APP_VERSION}, BW constructor : Fatal error during initialization, please contact support : contact@messe-basse-production.com\n`, err);
      })
      .finally(() => {
        if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW constructor : Website initialization done`); }
      });
  }


  // ======================================================================= //
  // ------------------ Website initialization process --------------------- //
  // ======================================================================= //


  /**
   * @name _fetchLanguage
   * @private
   * @async
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Internal method meant to be called only at the component
   * initialization stage, the most early possible, whose
   * purpose is to perform :
   * 1. Read local storage for any saved lang, or determine
   *    from the navigator object the user language, or
   *    default to 'en'
   * 2. A fetch call on the /assets/ folder to retrieve
   *    the nls file that matches the applied lang, either
   *    from local storage, 
   * 3. Once fetched, keys are parsed and stored.
   * </blockquote>
   * @return {Promise}
   **/
  _fetchLanguage() {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._fetchLanguage()`); }
    return new Promise((resolve, reject) => {
      // First read local storage if any is previously saved
      this._lang = localStorage.getItem('website-lang');
      // If not, check navigator (or default to 'en' then save to local storage)
      if (this._lang === null) {
        if (navigator.language.substring(0, 2) !== -1) {
          this._lang = navigator.language.substring(0, 2)
        } else {
          this._lang = 'en';
        }
        // Save value to local storage for further reloads
        localStorage.setItem('website-lang', this._lang);
      }
      // Now fetching the language file
      fetch(`assets/json/${this._lang}.json`).then(data => {
        if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._fetchLanguage() : Language keys successfully retrieven\n`, data); }
        data.json().then(nlsKeys => {
          if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._fetchLanguage() : Language keys successfully parsed\n`, nlsKeys); }
          // Store nls keys to instance
          this._nls = nlsKeys;
          // _fetchLanguage success
          resolve();
        }).catch(err => {
          if (DEBUG === true) { console.warn(`${APP_NAME} v${APP_VERSION}, BW._fetchLanguage() : Can't parse language keys, the JSON file may be is invalid\n`, err); }
          reject(err);
        });
      }).catch(err => {
        if (DEBUG === true) { console.warn(`${APP_NAME} v${APP_VERSION}, BW._fetchLanguage() : Couldn't retrieve language keys for /assets/json/${this._lang}.json\n`, err); }
        reject(err);
      });
    });
  }


  /**
   * @name _fetchInformation
   * @private
   * @async
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Internal method meant to be called only at the component
   * initialization stage, whose purpose is to perform :
   * 1. A fetch call on the api url to retrieve the band
   *   information, either from an online API or using the
   *   fallback static file served in /assets/ 
   * 2. Once fetched, keys are parsed and stored.
   * </blockquote>
   * @return {Promise}
   **/
  _fetchInformation() {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._fetchInformation()`); }
    return new Promise((resolve, reject) => {
      // Internal method to try to load from localStorage the latest saved data
      const dataRecovery = (success, failure, err) => {
        this._data = localStorage.getItem('website-data');
        // In case any data has been previously loaded, proceed
        if (this._data === null) {
          this._data = JSON.parse(this._data);
          if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._fetchInformation() : Website was able to recover data from local storage`); }
          success();
        } else {
          failure(err);
        }
      };
      // Depending on the applied language, we update the url to ask for current language
      let url = this._apiUrl;
      if (url.indexOf('assets') === -1) {
        url += `/api/nac?pLevel=5&locale=${this._lang}`;
      }
      // Perform the fetch call
      fetch(url).then(data => {
        if (data.status !== 200 && !data.ok) {
          if (DEBUG === true) { console.warn(`${APP_NAME} v${APP_VERSION}, BW._fetchInformation() : API didn't responded an expected result`); }
          dataRecovery(resolve, reject, new Error(`API responded with ${data.status}`));
        } else {
          if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._fetchInformation() : Band information successfully retrieven\n`, data); }
          data.json().then(bandKeys => {
            if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION},BW._fetchInformation() : Band information successfully parsed\n`, bandKeys); }
            // Store band information to instance
            this._band = bandKeys;
            // Save value to local storage for further reloads degraded modes
            localStorage.setItem('website-data', JSON.stringify(this._band));
            // _fetchInformation success
            resolve();
          }).catch(err => {
            if (DEBUG === true) { console.warn(`${APP_NAME} v${APP_VERSION}, BW._fetchInformation() : Can't parse band information, the JSON file may be is invalid\n`, err); }
            dataRecovery(resolve, reject, err);
          });
        }
      }).catch(err => {
        if (DEBUG === true) { console.warn(`${APP_NAME} v${APP_VERSION}, BW._fetchInformation() : Couldn't retrieve band information for ${this._apiUrl}\n`, err); }
        dataRecovery(resolve, reject, err);
      });
    });
  }


  /**
   * @name _validateInformation
   * @private
   * @async
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Internal method meant to ensure the band information
   * received are properly form, wether it comes from API
   * or from the fallback in /assets/
   * </blockquote>
   * @return {Promise}
   **/
  _validateInformation() {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._validateInformation()`); }
    return new Promise(resolve => {
      if (!this._band.type || this._band.type !== 'fallback-data') { // Coming from an API, by any randmoness lets say from Strapi 
        this._band = this._band.data.info;
      }
      resolve();
    });
  }


  /**
   * @name _initSharedElements
   * @private
   * @async
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Internal method meant to be called only at the component
   * initialization stage, whose purpose is to perform :
   * 1. Update the css values with the one defined in the band
   *    information, generate the background gradient with these
   *    values.
   * 2. Update the HTML language select with translated values
   *    and set the selected attribute to the relevant one
   * </blockquote>
   * @return {Promise}
   **/
  _initSharedElements() {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._initSharedElements()`); }
    return new Promise(resolve => {
      // Update css variables with received values
      document.documentElement.style.setProperty('--color-main', this._band.styles.mainColor);
      document.documentElement.style.setProperty('--gradientStart', this._band.styles.gradientStart);
      document.documentElement.style.setProperty('--gradientEnd', this._band.styles.gradientEnd);
      // Create filter css rule from main color color
      const rgb = Color.hexToRgb(this._band.styles.mainColor);
      const color = new Color(rgb[0], rgb[1], rgb[2]);
      const solver = new Solver(color);
      const result = solver.solve();
      document.documentElement.style.setProperty('--imageFilter', result.filter);
      // Update the HTML select object with applied language
      const select = document.getElementById('lang-select');
      for (let i = 0; i < select.children.length; ++i) {
        select.children[i].innerHTML = this._nls.lang[select.children[i].value];
        if (select.children[i].value === this._lang) {
          select.children[i].setAttribute('selected', true);
        }
      }
      // _initSharedElements success
      resolve();
    });
  }


  /**
   * @name _buildPage
   * @private
   * @async
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Internal method meant to be called only at the component
   * initialization stage, whose purpose is to build the proper
   * page content, depending on the required page. To do so, the
   * type attached to the body's dataset is inspected and should
   * be either index, events, listen or tree. The initialization
   * will fail otherwise
   * </blockquote>
   * @return {Promise}
   **/
  _buildPage() {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._buildPage()`); }
    return new Promise((resolve, reject) => {
      const postPageBuild = () => {
        // Hide loading overlay
        document.getElementById('loading-overlay').style.opacity = '0';
        // Display none on loading overlay when animation fade out is finished
        setTimeout(() => {
          document.getElementById('loading-overlay').style.display = 'none';
        }, 1200);
      };

      if (document.body.dataset.type === 'index') {
        this.__buildIndexPage();
        postPageBuild();
        resolve();
      } else if (document.body.dataset.type === 'events') {
        this.__buildEventsPage();
        postPageBuild();
        resolve();
      } else if (document.body.dataset.type === 'listen') {
        this.__buildListenPage();
        postPageBuild();
        resolve();
      } else if (document.body.dataset.type === 'tree') {
        this.__buildTreePage();
        postPageBuild();
        resolve();
      } else {
        if (DEBUG === true) { console.warn(`${APP_NAME} v${APP_VERSION}, BW._buildPage() : Unknown page type (${document.body.dataset.type}) to init the website with`); }
        reject(new Error('Invalid <body> type. Should be either index, events, listen or tree'));
      }
    });
  }


  /**
   * @name __buildIndexPage
   * @private
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * The index main page builder, which parses the band information and
   * fills the page with (if any for each category) upcoming events, band
   * releases, band members and pastMembers, medias and links.
   * </blockquote>
   **/
  __buildIndexPage() {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW.__buildIndexPage()`); }
    // Page specific nls
    document.querySelector('#band-name').innerHTML = this._band.name;
    document.querySelector('#band-picture').src = `${this._baseUrl}${this._band.picture[0].image.formats.large.url}`;
    document.querySelector('#band-desc').innerHTML = this.applyLangOnAsset(this._band.bio);
    document.querySelector('#listen-link').innerHTML = `<img src="./assets/img/controls/disc.svg" alt="listen">${this._nls.listenLink}`;
    document.querySelector('#events-link').innerHTML = `<img src="./assets/img/controls/mic.svg" alt="events">${this._nls.eventsLink}`;
    document.querySelector('#tree-link').innerHTML = `<img src="./assets/img/controls/find.svg" alt="listen">${this._nls.treeLink}`;
    document.querySelector('#works-section').innerHTML = this._nls.works;
    document.querySelector('#musicians-section').innerHTML = this._nls.musicians;
    document.querySelector('#medias-section').innerHTML = this._nls.medias;
    document.querySelector('#current-year').innerHTML = new Date().getFullYear();
    // Upcoming events only
    if (this._band.events.length > 0 && this._hasUpcomingEvents() === true) {
      document.querySelector('#events-section').innerHTML = this._nls.events;
      // Iterate event to only display upcoming ones
      let now = new Date();
      now = now.toISOString().split('T')[0];
      for (let i = this._band.events.length - 1; i >= 0; --i) {
        if (this._band.events[i].date >= now) {
          const container = document.createElement('DIV');
          const picture = document.createElement('IMG');
          picture.src = `${this._baseUrl}${this._band.events[i].picture.image.formats.medium.url}`;
          const label = document.createElement('P');
          label.innerHTML = `
            ${this._band.events[i].name}
            <span>${this.formatDate(this._band.events[i].date, this._lang)} – ${this._band.events[i].place}</span>
          `;
          container.appendChild(picture);
          container.appendChild(label);
          container.addEventListener('click', this.openUrl.bind(this, this._band.events[i].url));
          document.getElementById('events').appendChild(container);
        }
      }
    } else {
      document.querySelector('#events-section').parentNode.removeChild(document.querySelector('#events-section'));
      document.querySelector('#events').parentNode.removeChild(document.querySelector('#events'));
      if (this._band.events.length === 0) {
        document.querySelector('#events-link').parentNode.removeChild(document.querySelector('#events-link'));
      }
    }
    // band releases to be displayed on main page
    if (this._band.releases.length > 0) {
      // Iterate band release to build albums
      for (let i = 0; i < this._band.releases.length; ++i) {
        if (this._band.releases[i].showOnMainPage === true) {
          const container = document.createElement('DIV');
          container.dataset.url = this._getReleaseLink(this._band.releases[i].links);
          const picture = document.createElement('IMG');
          picture.src = `${this._baseUrl}${this._band.releases[i].cover.image.formats.medium.url}`;
          const date = new Intl.DateTimeFormat(this._lang, {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }).format(new Date(this._band.releases[i].date));
          const label = document.createElement('P');
          label.innerHTML = `
            ${this._band.releases[i].name}
            <span>${this._band.releases[i].artist}</span>
            <span>${date}</span>
          `;
          container.addEventListener('click', this.openUrl.bind(this, container.dataset.url));
          container.appendChild(picture);
          container.appendChild(label);
          document.getElementById('releases').appendChild(container);
        }
      }
    } else {
      document.querySelector('#works-section').parentNode.removeChild(document.querySelector('#works-section'));
      document.querySelector('#releases').parentNode.removeChild(document.querySelector('#releases'));
      document.querySelector('#listen-link').parentNode.removeChild(document.querySelector('#listen-link'));
    }
    // Current band members
    if (this._band.members.length > 0) {
      // Iterate through band members
      for (let i = 0; i < this._band.members.length; ++i) {
        const container = document.createElement('DIV');
        container.dataset.artist = this._band.members[i].name;
        const picture = document.createElement('IMG');
        picture.src = `${this._baseUrl}${this._band.members[i].picture.image.formats.medium.url}`;
        const label = document.createElement('P');
        label.innerHTML = `
          ${this._band.members[i].name}
          <span>${(this._band.members[i].picture.credit !== null) ? '© ' + this._band.members[i].picture.credit : ''}</span>
          <span class="learn-more">${this._nls.learnMore}</span>
        `;
        container.addEventListener('click', this._artistModal.bind(this, this._band.members[i]));
        container.appendChild(picture);
        container.appendChild(label);
        document.getElementById('artists').appendChild(container);
      }
    } else {
      document.querySelector('#works-section').parentNode.removeChild(document.querySelector('#works-section'));
      document.querySelector('#releases').parentNode.removeChild(document.querySelector('#releases'));
      document.querySelector('#listen-link').parentNode.removeChild(document.querySelector('#listen-link'));
    }
    // Iterate through past band members if any
    if (this._band.pastMembers.length > 0) {
      const container = document.createElement('DIV');
      container.classList.add('past-members');
      const label = document.createElement('P');
      label.innerHTML = `
        ${this._nls.pastMembers}
        <span id="learn-more" class="learn-more">${this._nls.learnMore}</span>
      `;
      container.addEventListener('click', this._pastMembersModal.bind(this, this._band.pastMembers));
      container.appendChild(label);
      document.getElementById('artists').appendChild(container);
    }
    // Band media
    if (this._band.medias.length > 0) {
      // Iterate through band's medias
      for (let i = 0; i < this._band.medias.length; ++i) {
        let container = null;
        if (this._band.medias[i].type === 'iframe') {
          container = document.createElement('IFRAME');
          container.title = this._band.medias[i].name;
          container.src = this._band.medias[i].link;
          container.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-popups');
          container.setAttribute('frameborder', '0');
          container.setAttribute('allowfullscreen', '1');
        } else if (this._band.medias[i].type === 'image') {
          container = document.createElement('IMG');
          container.src = `${this._baseUrl}${this._band.medias[i].image.image.formats.medium.url}`;
        }
        document.getElementById('medias').appendChild(container);
      }
    } else {
      document.querySelector('#medias-section').parentNode.removeChild(document.querySelector('#medias-section'));
      document.querySelector('#medias').parentNode.removeChild(document.querySelector('#medias'));
    }
    // Remove links button if no links hold into the band info
    if (this._band.links.length === 0) {
      document.querySelector('#tree-link').parentNode.removeChild(document.querySelector('#tree-link'));
    }
    // Now build page scroll
    this._mainScroll = new window.ScrollBar({
      target: document.getElementById('content-wrapper'),
      minSize: 200,
      style: {
        color: this._band.styles.mainColor
      }
    });
    // Force render after scroll creation to make scrollbar properly resized to content
    setTimeout(() => {
      this._mainScroll.updateScrollbar();
    }, 200);
  }


  /**
   * @name __buildEventsPage
   * @private
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * The events page builder, which parses the band information and
   * fills the page with upcoming events and past events (separated)
   * </blockquote>
   **/
  __buildEventsPage() {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW.__buildEventsPage()`); }
    // In case no event, redirect to index
    if (this._band.events.length === 0) {
      window.location = '/';
    }
    // Page specific nls
    document.querySelector('#upcoming-section').innerHTML = this._nls.events;
    document.querySelector('#past-section').innerHTML = this._nls.pastEvents;
    // Parsing current date
    let now = new Date();
    now = now.toISOString().split('T')[0];
    // Store which events are past and beyond today
    let upcoming = 0;
    let past = 0;
    // Parse and build each event in the proper section
    for (let i = this._band.events.length - 1; i >= 0; --i) {
      let target;
      if (this._band.events[i].date >= now) {
        ++upcoming;
        target = document.getElementById('upcoming-events');
      } else {
        ++past;
        target = document.getElementById('past-events');
      }

      const container = document.createElement('DIV');
      const picture = document.createElement('IMG');
      picture.src = `${this._baseUrl}${this._band.events[i].picture.image.formats.medium.url}`;
      const label = document.createElement('P');
      label.innerHTML = `
        <br>
        <h2>${this._band.events[i].name}</h2>
        <span><i>${this.formatDate(this._band.events[i].date, this._lang)} – ${this._band.events[i].place}</i></span>
        <br><br>
        <span style="text-align:justify;text-indent:var(--spacing)">${this.applyLangOnAsset(this._band.events[i].description)}</span>
      `;
      container.appendChild(picture);
      container.appendChild(label);
      container.addEventListener('click', this.openUrl.bind(this, this._band.events[i].url));
      target.appendChild(container);
    }

    if (upcoming === 0) {
      document.querySelector('#upcoming-section').parentNode.removeChild(document.querySelector('#upcoming-section'));
      document.querySelector('#upcoming-events').parentNode.removeChild(document.querySelector('#upcoming-events'));
    }

    if (past === 0) {
      document.querySelector('#past-section').parentNode.removeChild(document.querySelector('#past-section'));
      document.querySelector('#past-events').parentNode.removeChild(document.querySelector('#past-events'));
    }
    // Now build page scroll
    this._mainScroll = new window.ScrollBar({
      target: document.getElementById('content-wrapper'),
      minSize: 200,
      style: {
        color: this._band.styles.mainColor
      }
    });
    // Force render after scroll creation to make scrollbar properly resized to content
    setTimeout(() => {
      this._mainScroll.updateScrollbar();
    }, 200);
  }


  /**
   * @name __buildListenPage
   * @private
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * The listen page builder, which parses the band information and
   * fills the page with all band's releases. Allowing to listen to the
   * audio extract, list track and provide links pointing to each release
   * </blockquote>
   **/
  __buildListenPage() {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW.__buildListenPage()`); }
    // In case no releases, redirect to index
    if (this._band.releases.length === 0) {
      window.location = '/';
    }
    // Page specific nls
    document.querySelector('#release-from').innerHTML = this._nls.from;
    document.querySelector('#listen-online').innerHTML = this._nls.listenOnline;
    document.querySelector('#see-more-links').innerHTML = this._nls.seeMore;
    document.querySelector('#published-on').innerHTML = this._nls.publishedOn;
    // Internal useful variables
    const progress = document.getElementById('current-progress');
    const overlay = document.getElementById('modal-overlay');
    let audio = new Audio();
    let activeRelease = 0;
    // Define internal functions to update UI according to selected release
    const updateRelease = () => {
      // Reset audio playback and playback UI
      audio.pause();
      audio.currentTime = 0;
      progress.style.width = '0';
      // Update active release
      const release = this._band.releases[activeRelease];
      const date = new Intl.DateTimeFormat(this._lang, {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }).format(new Date(release.date));
      // Update blurred backgrounds
      document.getElementById('release-background').style.backgroundImage = `url('${this._baseUrl}${release.cover.image.formats.medium.url}')`;
      document.getElementById('release-background-bottom').style.backgroundImage = `url('${this._baseUrl}${release.cover.image.formats.medium.url}')`;
      // Update release primitive information
      document.getElementById('release-cover').src = `${this._baseUrl}${release.cover.image.formats.medium.url}`;
      document.getElementById('release-duration').innerHTML = release.duration;
      document.getElementById('release-title').innerHTML = release.name;
      document.getElementById('release-artist').innerHTML = release.artist;
      document.getElementById('release-date').innerHTML = date;
      document.getElementById('label-link').innerHTML = release.label;
      document.getElementById('label-link').href = release.labelUrl;
      // Update view links according to the selected release
      for (let i = 0; i < release.links.length; ++i) {
        if (release.links[i].url === '') { // Link type has no url and should be disabled
          document.getElementById(release.links[i].type).classList.add('disabled'); // Only disabled button
        } else { // Update link information
          document.getElementById(release.links[i].type).classList.remove('disabled'); // Clear previous disabled class
          document.getElementById(release.links[i].type).href = release.links[i].url; // Update url href link
        }
      }
      // Create tracks and append them to the concerned DOM
      document.getElementById('release-tracklist').innerHTML = this.__buildTrackCredits(release.tracks);
      // Update justify content if scroll exists
      if (document.getElementById('release-tracklist').scrollHeight > document.getElementById('release-tracklist').clientHeight) {
        document.getElementById('release-tracklist').style.display = 'inherit';
        setTimeout(() => {
          const trackScroll = new window.ScrollBar({
            target: document.getElementById('release-tracklist'),
            style: {
              color: this._band.styles.mainColor
            }
          });
          // Force raf after scroll creation to make scrollbar properly visible
          requestAnimationFrame(() => {
            trackScroll.updateScrollbar();
          });
        }, 100);
      }
      audio = new Audio(`${this._baseUrl}${release.audio.url}`);
      handlePlayback(audio);
      // Update pager selected item
      if (this._band.releases.length < 35 && this._band.releases.length !== 1) {
        document.getElementById('release-pager').children[activeRelease].classList.add('selected');
      }
    };
    // Handle the audio playback and events
    const handlePlayback = () => {
      const button = document.getElementById('play-pause');
      button.src = 'assets/img/controls/play.svg';
      const progressTrack = document.getElementById('progress-bar');
      const progress = document.getElementById('current-progress');
      let playing = false;
      // Handle click on play/pause button
      button.addEventListener('click', () => {
        if (playing === true) {
          playing = false;
          button.src = 'assets/img/controls/play.svg';
          audio.pause();
        } else {
          playing = true;
          button.src = 'assets/img/controls/pause.svg';
          audio.play();
        }
      });
      // Update progress on audio playing
      audio.addEventListener('timeupdate', () => {
        progress.style.width = `${(audio.currentTime / audio.duration) * 100}%`;
      });
      // Reset progress and audio when playback reached the end of tracks
      audio.addEventListener('ended', () => {
        audio.currentTime = 0;
        progress.style.width = '0';
        button.src = 'assets/img/controls/play.svg';
        playing = false;
      });
      // User manually seek a part of audio
      progressTrack.addEventListener('click', event => {
        if (playing === true) {
          const box = progressTrack.getBoundingClientRect();
          audio.currentTime = ((event.clientX - box.left) / box.width) * audio.duration;
          progress.style.width = `${(audio.currentTime / audio.duration) * 100}%`;
        }
      });
    };
    // Previous and next release event handling if more than one release
    if (this._band.releases.length === 1) {
      document.getElementById('release-previous').style.display = 'none';
      document.getElementById('release-next').style.display = 'none';
    } else {
      document.getElementById('release-previous').addEventListener('click', e => {
        e.target.blur();
        if (this._band.releases.length < 35 && this._band.releases.length !== 1) {
          document.getElementById('release-pager').children[activeRelease].classList.remove('selected');
        }
        activeRelease = (this._band.releases.length + activeRelease - 1) % this._band.releases.length;
        updateRelease();
      });
      document.getElementById('release-next').addEventListener('click', e => {
        e.target.blur();
        if (this._band.releases.length < 35 && this._band.releases.length !== 1) {
          document.getElementById('release-pager').children[activeRelease].classList.remove('selected');
        }
        activeRelease = (activeRelease + 1) % this._band.releases.length;
        updateRelease();
      });

      if (this._band.releases.length && this._band.releases.length < 35 && this._band.releases.length !== 1) {
        for (let i = 0; i < this._band.releases.length; ++i) {
          const releasePage = document.createElement('A');
          releasePage.innerHTML = '●';
          releasePage.addEventListener('click', e => {
            document.getElementById('release-pager').children[activeRelease].classList.remove('selected');
            const parent = e.target.parentNode;
            activeRelease = Array.prototype.indexOf.call(parent.children, e.target);
            updateRelease();
          });
          releasePage.style.margin = `0 ${(3.5 / this._band.releases.length)}rem`;
          document.getElementById('release-pager').appendChild(releasePage);
        }

        document.getElementById('release-pager').style.fontSize = `${(20 / this._band.releases.length) % 5.5}rem`;
      }
    }

    // Open modal event
    document.getElementById('see-more-links').addEventListener('click', () => {
      fetch('assets/html/modal/seemoremodal.html').then(data => {
        overlay.style.display = 'flex';
        data.text().then(htmlString => {
          overlay.appendChild(document.createRange().createContextualFragment(htmlString));
          const release = this._band.releases[activeRelease];
          for (let i = 0; i < release.moreLinks.length; ++i) {
            if (release.moreLinks[i].url === '') { // Link type has no url and should be disabled
              document.getElementById(release.moreLinks[i].type).classList.add('disabled'); // Only disabled button
            } else { // Update link information
              document.getElementById(release.moreLinks[i].type).classList.remove('disabled'); // Clear previous disabled class
              document.getElementById(release.moreLinks[i].type).href = release.moreLinks[i].url; // Update url href link
            }
          }
          overlay.querySelector('#close-modal-button').innerHTML = this._nls.close;
          requestAnimationFrame(() => overlay.style.opacity = 1);
        });
      }).catch(e => console.error(e));
    });
    // Update UI with first release available in array
    updateRelease();
  }


  /**
   * @name __buildTreePage
   * @private
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * The tree page builder, which parses the band information and
   * fills the page with all band's links, and make them clickable
   * </blockquote>
   **/
  __buildTreePage() {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW.__buildTreePage()`); }
    // In case no links, redirect to index
    if (this._band.links.length === 0) {
      window.location = '/';
    }
    // Iterate over link to create link content
    for (let i = 0; i < this._band.links.length; ++i) {
      document.querySelector('#link-container').innerHTML += `
      <a href="${this._band.links[i].url}" class="link" target="_blank" rel="noopener noreferrer">
        <img src="assets/img/logo/${this._band.links[i].type}.svg" width="25px">
        <p>${this._band.links[i].name}</p>
      </a>
      `;
    }

    this._mainScroll = new window.ScrollBar({
      target: document.getElementById('link-wrapper'),
      style: {
        color: this._band.styles.mainColor
      }
    });
    // Force render after scroll creation to make scrollbar properly resized to content
    setTimeout(() => {
      this._mainScroll.updateScrollbar();
    }, 200);
  }


  /**
   * @name _listenEvents
   * @private
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Internal method meant to be called only at the component
   * initialization stage, whose purpose is to listen to language
   * update event (which reload the page) and the global close
   * modal event.
   * </blockquote>
   * @return {Promise}
   **/
  _listenEvents() {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._listenEvents()`); }
    return new Promise(resolve => {
      // Set listener to reload the page with the new language
      const select = document.getElementById('lang-select');
      select.addEventListener('change', e => {
        localStorage.setItem('website-lang', e.target.value);
        window.location.reload();
      });
      // Blur modal event
      document.getElementById('modal-overlay').addEventListener('click', this.closeModal.bind(this));
      resolve();
    });
  }


  // ======================================================================= //
  // ------------------- Utils methods for main page ----------------------- //
  // ======================================================================= //


  /**
   * @name _hasUpcomingEvents
   * @private
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * A method to check wether the band info is holding event,
   * and more precisely, if events are upcoming or not (at
   * least one event upcoming will be enough to be true). It
   * then returns a boolean giving this state.
   * </blockquote>
   * @return {Boolean}
   **/
  _hasUpcomingEvents() {
    let now = new Date();
    now = now.toISOString().split('T')[0];
    for (let i = 0; i < this._band.events.length; ++i) {
      // At least one event is upcoming, early return
      if (this._band.events[i].date >= now) {
        return true;
      }
    }
    // False by default
    return false;
  }


  /**
   * @name _artistModal
   * @private
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Builds a single modal holding all information for a given band members.
   * </blockquote>
   * @param {Object} artist - The band member object
   **/
  _artistModal(artist) {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._artistModal()\n`, artist); }
    const overlay = document.getElementById('modal-overlay');
    // Open modal event
    fetch(`assets/html/modal/biomodal.html`).then(data => {
      overlay.style.display = 'flex';
      data.text().then(htmlString => {
        const container = document.createRange().createContextualFragment(htmlString);
        container.querySelector('#artist-name').innerHTML = artist.name;
        container.querySelector('#artist-picture').src = `${this._baseUrl}${artist.picture.image.formats.medium.url}`;
        for (let i = 0; i < artist.roles.length; ++i) {
          container.querySelector('#artist-roles').innerHTML += this._nls.roles[artist.roles[i].role];
          if (i + 1 < artist.roles.length) {
            container.querySelector('#artist-roles').innerHTML += ', ';
          }
        }

        if (artist.range.length > 0) {
          container.querySelector('#artist-roles').innerHTML += ` ${this._nls.since} ${artist.range.split('-')[0]}`;
        }

        container.querySelector('#artist-bio').innerHTML = this.applyLangOnAsset(artist.bio);
        container.querySelector('#close-modal-button').innerHTML = this._nls.close;
        overlay.appendChild(container);
        requestAnimationFrame(() => overlay.style.opacity = 1);
      }).catch(err => {
        if (DEBUG === true) { console.error(`${APP_NAME} v${APP_VERSION}, BW._artistModal() : Unable to parse the modal template\n`, err); }
      });
    }).catch(err => {
      if (DEBUG === true) { console.error(`${APP_NAME} v${APP_VERSION}, BW._artistModal() : Unable to load the modal template\n`, err); }
    });
  }


  /**
   * @name _pastMembersModal
   * @private
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Builds a single modal holding all former band members.
   * </blockquote>
   * @param {Object[]} pastMembers - Array of former band members
   **/
  _pastMembersModal(pastMembers) {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._pastMembersModal()\n`, pastMembers); }
    const overlay = document.getElementById('modal-overlay');
    // Open modal event
    fetch(`assets/html/modal/pastmembersmodal.html`).then(data => {
      overlay.style.display = 'flex';
      data.text().then(htmlString => {
        const container = document.createRange().createContextualFragment(htmlString);
        container.querySelector('#modal-title').innerHTML = this._nls.pastMembers;
        const artistsContainer = container.querySelector('#past-members-container');
        for (let i = 0; i < pastMembers.length; ++i) {
          const member = document.createElement('DIV');
          member.classList.add('past-member');
          let roles = '';
          for (let j = 0; j < pastMembers[i].roles.length; ++j) {
            roles += this._nls.roles[pastMembers[i].roles[j].role];
            if (j + 1 < pastMembers[i].roles.length) {
              roles += ', ';
            }
          }
          roles += ` ${this._nls.from} ${pastMembers[i].range.split('-')[0]} ${this._nls.to} ${pastMembers[i].range.split('-')[1]}`;
          member.innerHTML = `
          <div><img src="${this._baseUrl}${pastMembers[i].picture.image.formats.medium.url}"><i>© ${pastMembers[i].picture.credit}</i></div>
          <div class="past-member-infos">
            <span><h3>${pastMembers[i].name}</h3> – <i>${roles}</i></span>
            <p>${this.applyLangOnAsset(pastMembers[i].bio)}</p>
          </div>
          `;
          artistsContainer.appendChild(member);
        }
        container.querySelector('#close-modal-button').innerHTML = this._nls.close;
        overlay.appendChild(container);
        // Force timeout to wait for draw, then raf to display scroll
        setTimeout(() => {
          const scroll = new window.ScrollBar({
            target: overlay.querySelector('#past-members-container'),
            style: {
              color: this._band.styles.mainColor
            }
          });
          // Force raf after scroll creation to make scrollbar properly visible
          requestAnimationFrame(() => {
            scroll.updateScrollbar();
          });
        }, 100);
        // Open modal
        requestAnimationFrame(() => overlay.style.opacity = 1);
      }).catch(err => {
        if (DEBUG === true) { console.error(`${APP_NAME} v${APP_VERSION}, BW._pastMembersModal() : Unable to parse the modal template\n`, err); }
      });
    }).catch(err => {
      if (DEBUG === true) { console.error(`${APP_NAME} v${APP_VERSION}, BW._pastMembersModal() : Unable to load the modal template\n`, err); }
    });
  }


  /**
   * @name _getReleaseLink
   * @private
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Returns the latest URL link of the list by default, but if any link
   * is a YouTube one, it will be selected as prime choice
   * </blockquote>
   * @param {Object[]} tracks - Array of links object (type/url)
   * @return {String}
   **/
  _getReleaseLink(links) {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW._getReleaseLink()\n`, links); }
    let url = '';
    for (let i = 0; i < links.length; ++i) {
      if (links[i].url !== '') {
        url = links[i].url;

        if (links[i].type === 'youtube') {
          return links[i].url;
        }
      }
    }

    return url;
  }


  // ======================================================================= //
  // ------------------ Utils methods for listen page ---------------------- //
  // ======================================================================= //


  /**
   * @name __buildTrackCredits
   * @private
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Format an incoming array of track with an all-in-one DOM object to be
   * used as-is. It displays the title, duration, author and composer.
   * </blockquote>
   * @param {Object[]} tracks - Array of tracks for a given release
   * @return {Object}
   **/
  __buildTrackCredits(tracks) {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW.__buildTrackCredits()\n`, tracks); }
    let dom = '';
    for (let i = 0; i < tracks.length; ++i) {
      dom += `<h3>${i + 1}. ${tracks[i].name} – ${tracks[i].duration}</h3><p>`;
      if (tracks[i].composer !== '') { // Add composer if any
        dom += `<i>${this._nls.composer}</i> : ${tracks[i].composer}<br>`;
      }
      if (tracks[i].author !== '') { // Add author if any
        dom += `<i>${this._nls.author}</i> : ${tracks[i].author}`;
      }
      dom += `</p>`;
    }
    return dom;
  }


  // ======================================================================= //
  // ----------------------- Global utils methods -------------------------- //
  // ======================================================================= //


  /**
   * @name openUrl
   * @public
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Wrapper method to enforce a new tab opening when a link
   * is clicked. 
   * </blockquote>
   * @param {String} url - The URL to reach in a new tab. URL is NOT tested
   **/
  openUrl(url) {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW.openUrl()\n`, url); }
    window.open(url, '_blank').focus();
  }


  /**
   * @name applyLangOnAsset
   * @public
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Depending on band information source (local fallback or API), a given
   * string is either already translated (API) or is returned as an object
   * which holds nls keys for each (fallback). If incoming argument is an
   * object, we consider that the fallback local data is in use, otherwise
   * if it is a string, we consider it is already translated and the string
   * is used as-is.
   * </blockquote>
   * @param {String|Object} asset - Either atranslated string or an object containing all nls
   * @return {String}
   **/
  applyLangOnAsset(asset) {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW.applyLangOnAsset()\n`, asset); }
    if (asset[this._lang]) { // Fallback format
      return asset[this._lang];
    } else if (typeof asset === 'string') { // From API, receiving already translated string
      return window.marked.parse(asset);
    } else {
      const keys = Object.keys(asset);
      return asset[keys[0]];
    }
  }


  /**
   * @name formatDate
   * @public
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Format a date into a readable one, handle EN differently, as always
   * </blockquote>
   * @param {String} date - The input date (ISO YYYY-MM-DD)
   * @param {String} lang - The target lang to format the date with
   * @return {String}
   **/
  formatDate(date, lang) {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW.formatDate()\n`, date, lang); }
    const dateObj = new Date(date);
    const formatter = new Intl.DateTimeFormat(lang, { month: 'long' });
    const month = formatter.format(dateObj);
    if (lang === 'en') {
      return `${month} ${dateObj.getDate()}, ${dateObj.getFullYear()}`;
    } else {
      return `${dateObj.getDate()} ${this.capitalizeFirstLetter(month)} ${dateObj.getFullYear()}`;
    }
  }


  /**
   * @name capitalizeFirstLetter
   * @public
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Small utility to capitalize the first letter only is clicked. 
   * </blockquote>
   * @param {String} input - The input to capitalize the first letter
   * @return {String}
   **/
  capitalizeFirstLetter(input) {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW.capitalizeFirstLetter()\n`, input); }
    return input.charAt(0).toUpperCase() + input.slice(1);
  }


  /**
   * @name closeModal
   * @public
   * @type {Function}
   * @memberof BW
   * @copyright © Messe Basse Production 2026
   * @description <blockquote>
   * Hide any modal visible in the modal-overlay DIV
   * is clicked. 
   * </blockquote>
   * @param {Event} e - The click event on the modal-overlay
   **/
  closeModal(e) {
    if (DEBUG === true) { console.log(`${APP_NAME} v${APP_VERSION}, BW.closeModal()\n`, e); }

    if (e.target.id !== 'modal-overlay' && e.target.className !== 'close-modal') {
      return;
    }

    const overlay = document.getElementById('modal-overlay');
    if (overlay.style.display === 'flex') {
      overlay.style.opacity = 0;
      setTimeout(() => {
        overlay.innerHTML = '';
        overlay.style = '';
      }, 400);
    }
  }


}


export default BW;
