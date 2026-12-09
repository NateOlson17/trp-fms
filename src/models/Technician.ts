import { push, ref, update } from 'firebase/database';

import rtdb from '@/src/services/DBConfig';
import requestDBUpdate from '@/src/services/DBUpdateHandler';


export default class Technician {
	name: string;
	contact: string;
	roles: {lx: number, ax: number, lsr: number, vdo: number};
	location: string;
	notes: string;
	key: string;
	archived: boolean;

	constructor(args: {
		name: string, 
		contact: string, 
		roles: {lx: number, ax: number, lsr: number, vdo: number},
		location: string,
		notes: string,
		key: string,
		archived?: boolean
	}) {
		this.name = args.name;
		this.contact = args.contact;
		this.roles = args.roles;
		this.location = args.location;
		this.notes = args.notes;
		this.key = args.key;
		this.archived = args.archived ?? false;
	}

	pushToDB = () => {
		push(ref(rtdb, 'TechnicianContainer/'), 
			Object.fromEntries(Object.entries(this).filter(entry => typeof entry[1] != 'function' && entry[0] != 'key'))
		);
		requestDBUpdate();
	}

	updateDetails = async (details: Pick<Technician, 'name' | 'contact' | 'roles' | 'location' | 'notes'>) => {
		await update(ref(rtdb, `TechnicianContainer/${this.key}`), details);
		requestDBUpdate();
	}

	archive = async () => {
		await update(ref(rtdb, `TechnicianContainer/${this.key}`), {archived: true, old: null});
		requestDBUpdate();
	}
}