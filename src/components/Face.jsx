import Photo from './Photo';

// A person's round photo, or their first letter. Size comes from `--s` in the styles.
export default function Face({ name, photo }) {
  return <span className="pic" aria-hidden="true">{photo ? <Photo src={photo} width={256} /> : name?.trim()[0]?.toUpperCase()}</span>;
}
