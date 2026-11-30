import { IconButton } from '../IconButton';

type Props = {
  onClick: () => void;
  /** Accessible name, for example "Back". */
  label: string;
};

// The round "back" button: an IconButton with the back chevron.
export function BackButton({ onClick, label }: Props) {
  return <IconButton icon="back" label={label} onClick={onClick} />;
}
