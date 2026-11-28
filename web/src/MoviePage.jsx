import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getMovie } from "./api";
import {
  STATUS_LABEL,
  androidVlcUrl,
  openMacLocalPlayer,
  macUsesM3uPlayer,
  openAndroidFolder,
  detectDevice,
  displayTitle,
  formatDuration,
  formatRating,
  secondaryTitle,
  windowsFolderUrl,
} from "./format";

function kinopoiskRating(value, label) {
  const rating = formatRating(value);
  if (rating) return `${label} ${rating}`;
  return <strong>{label} N/A</strong>;
}

function TmdbPersonLink({ url }) {
  if (!url) return null;
  return (
    <>
      {" · "}
      <a className="external-link" href={url} target="_blank" rel="noopener noreferrer">
        TMDB
      </a>
    </>
  );
}

export function MoviePage() {
  const { id } = useParams();
  const location = useLocation();
  const device = detectDevice();
  const fileRef = useRef(null);
  const folderRef = useRef(null);
  const [movie, setMovie] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [noteKey, setNoteKey] = useState(0);

  function showNote(text) {
    setNote(text);
    setNoteKey((key) => key + 1);
  }

  useEffect(() => {
    let cancel = false;
    getMovie(id)
      .then((data) => {
        if (!cancel) setMovie(data);
      })
      .catch(() => {
        if (!cancel) setError("Карточка не открылась");
      });
    return () => {
      cancel = true;
    };
  }, [id]);

  async function copyValue(value, input) {
    try {
      await navigator.clipboard.writeText(value);
      showNote("Путь скопирован");
    } catch {
      input.current?.focus();
      input.current?.select();
      showNote("Выделите путь и скопируйте его вручную");
    }
  }

  const back = location.state?.search ? `/?${location.state.search}` : "/";

  if (error) {
    return (
      <div className="wrap">
        <p className="banner warn">{error}</p>
        <Link to={back}>К каталогу</Link>
      </div>
    );
  }
  if (!movie) {
    return (
      <div className="wrap">
        <p className="muted">Загрузка…</p>
      </div>
    );
  }

  const macM3u = macUsesM3uPlayer();
  const filePath = device === "windows" ? movie.unc_path : device === "mac" ? movie.mount_path : movie.smb_url;

  const meta = [
    movie.year,
    movie.file_year && movie.file_year !== movie.year ? `в файле ${movie.file_year}` : "",
    formatDuration(movie.duration_sec),
    kinopoiskRating(movie.rating_kp, "Кинопоиск"),
    formatRating(movie.rating_tmdb) ? `TMDB ${formatRating(movie.rating_tmdb)}` : "",
    movie.share_name,
  ].filter(Boolean);

  async function copyId() {
    const value = String(movie.id);
    try {
      await navigator.clipboard.writeText(value);
      showNote("Номер карточки скопирован");
    } catch {
      showNote(`Номер карточки: ${value}`);
    }
  }

  return (
    <div className="wrap">
      {note ? (
        <p
          key={noteKey}
          className="note page-toast"
          role="status"
          onAnimationEnd={() => setNote("")}
        >
          {note}
        </p>
      ) : null}
      <Link className="back" to={back}>
        К каталогу
      </Link>
      <article className="detail">
        {movie.poster_url ? (
          <img className="detail-poster" src={movie.poster_url} alt="" />
        ) : (
          <div className="poster-fallback detail-poster">{displayTitle(movie)}</div>
        )}
        <div>
          {STATUS_LABEL[movie.status] ? <span className="tag">{STATUS_LABEL[movie.status]}</span> : null}
          <h1>{displayTitle(movie)}</h1>
          {secondaryTitle(movie) ? <p className="sub title-en">{secondaryTitle(movie)}</p> : null}
          <p className="meta">
            <button type="button" className="text-button" onClick={copyId}>
              Карточка {movie.id}
            </button>
            {meta.map((part, index) => (
              <span key={index}>
                {" · "}
                {part}
              </span>
            ))}
          </p>
          <div className="genre-row">
            {movie.genres.map((genre) => (
              <Link key={genre.id} className="genre" to={`/?genre_id=${genre.id}`}>
                {genre.name}
              </Link>
            ))}
          </div>
          {(movie.countries || []).length > 0 ? (
            <p className="meta-links">
              {(movie.countries || []).map((country, index) => (
                <span key={country.id}>
                  {index ? ", " : "Страна: "}
                  <Link to={`/?country_id=${country.id}`}>{country.name}</Link>
                </span>
              ))}
            </p>
          ) : null}
          {(movie.directors || []).length > 0 ? (
            <p className="meta-links">
              {(movie.directors || []).map((director, index) => (
                <span key={director.id}>
                  {index ? ", " : "Режиссёр: "}
                  <Link to={`/?director_id=${director.id}`}>{director.name}</Link>
                  <TmdbPersonLink url={director.tmdb_url} />
                </span>
              ))}
            </p>
          ) : null}
          {movie.overview_ru ? <p className="overview">{movie.overview_ru}</p> : null}
          {movie.error && movie.status === "failed" ? <p className="muted">{movie.error}</p> : null}
        </div>
      </article>

      <section className="paths">
        <label>
          Файл
          <input ref={fileRef} readOnly value={filePath} />
        </label>
        <button type="button" onClick={() => copyValue(filePath, fileRef)}>
          Копировать файл
        </button>
        <label>
          Папка
          <input ref={folderRef} readOnly value={movie.folder_unc} />
        </label>
        <button type="button" onClick={() => copyValue(movie.folder_unc, folderRef)}>
          Копировать папку
        </button>
        {device === "windows" ? (
          <a className="play" href={`/api/movies/${movie.id}/playlist.m3u`}>
            В плеер
          </a>
        ) : macM3u ? (
          <button
            type="button"
            className="play"
            onClick={() => openMacLocalPlayer(movie.mount_path, fileRef, showNote)}
          >
            В плеер
          </button>
        ) : device === "android" ? (
          <a className="play" href={androidVlcUrl(movie.smb_url, movie.file_name)}>
            В плеер
          </a>
        ) : (
          <a className="play" href={movie.smb_url}>
            В плеер
          </a>
        )}
        {device === "android" ? (
          <button
            type="button"
            className="play secondary"
            onClick={() => openAndroidFolder(movie.folder_smb_url, showNote)}
          >
            Открыть папку
          </button>
        ) : (
          <a
            className="play secondary"
            href={device === "windows" ? windowsFolderUrl(movie.folder_unc, movie.file_name) : movie.folder_smb_url}
          >
            Открыть папку
          </a>
        )}
        <p className="muted">
          {device === "windows"
            ? "«В плеер» скачивает короткий список для VLC или MPC-HC: файл читается с шары Keenetic. «Открыть папку» ищет этот файл в папке на шаре (как Win+E с поиском по имени, не как explorer /select). Если путь не подхватился, скопируйте UNC файла и в Проводнике вставьте его в адресную строку."
            : device === "android"
              ? "«В плеер» — VLC. «Открыть папку» открывает каталог в AndSMB (`remote_folder` — только папка, не файл). `SMB_CLIENT_HOST` — IP как в AndSMB."
              : macM3u
                ? "В Chrome на Mac плеер из ссылки не открыть: подключите шару («Открыть папку»), «В плеер» копирует /Volumes/… — MKPlayer → Файл → Открыть (Cmd+V). Safari — smb в VLC/IINA."
                : "Ссылки smb:// открывают файл в VLC или IINA и папку в Finder, если шара доступна. Для MKPlayer смонтируйте шару и откройте путь из поля «Файл» (/Volumes/…)."}
        </p>
      </section>

      <section>
        <h2>Актёры</h2>
        {movie.actors.length === 0 ? <p className="muted">Список появится после сопоставления с TMDB.</p> : null}
        <ul className="cast">
          {movie.actors.map((actor) => (
            <li key={actor.id}>
              <Link to={`/?actor_id=${actor.id}`}>{actor.name}</Link>
              <TmdbPersonLink url={actor.tmdb_url} />
              {actor.character ? <span className="muted"> · {actor.character}</span> : null}
              {actor.is_lead ? <span className="tag">главная роль</span> : null}
              {actor.popular ? <span className="tag gold">популярный</span> : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
