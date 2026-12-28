import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, StyleSheet, View, Text, TouchableOpacity, ScrollView, Animated, PanResponder, TextInput, Platform, useWindowDimensions, Easing } from 'react-native';
import * as Linking from 'expo-linking';

import Ionicons from '@expo/vector-icons/Ionicons';

import type Technician from '@/src/models/Technician';
import Gear, { GearCategory, GearContainer } from '@/src/models/Gear';
import Event, { EVENT_GEAR_CATEGORY_KEYS, EventGearCategory, STATUS, GearList } from '@/src/models/Event';

import Dropdown from '@/src/components/Dropdown';
import Radio from '@/src/components/Radio';

import globalStyles, { COLORS, dateToLocalTrunc, KeyVal, STD_OPTIONS } from '@/src/globals';


const DetailItem = (props: {label: string, text: string}) => (
	<View>
		<View style={styles.textBubble}><Text style={globalStyles.textInput}>{props.label}</Text></View>
		<Text style={globalStyles.textInput}>{props.text}</Text>
	</View> 
)

const openLocationInMaps = (location: string) => {
	const encodedLocation = encodeURIComponent(location);
	const url = Platform.OS === 'ios'
		? `http://maps.apple.com/?q=${encodedLocation}`
		: `geo:0,0?q=${encodedLocation}`;
	return Linking.openURL(url);
}

const DetailOverview = (props: {event: Event}) => (
	<View>
		<View style={styles.overviewRow}>
			<View>
				<View style={styles.textBubble}><Text style={globalStyles.textInput}>STATUS</Text></View>
				<View style={{...styles.textBubble, backgroundColor: props.event.status.color, marginBottom: 0}}><Text style={globalStyles.textInput}>{props.event.status.name}</Text></View>
			</View>

			<DetailItem label={'MANAGER'} text={props.event.getManager()?.name ?? 'UNKNOWN'}/>
		</View>

		<View style={styles.overviewRow}>
			<DetailItem label={'CLIENT'} text={props.event.client as string}/>

			<View>
				<View style={styles.textBubble}><Text style={globalStyles.textInput}>CONTACT</Text></View>
				<View style={{flexDirection: 'row'}}>
					<Text style={globalStyles.textInput}>{props.event.contact}</Text>
					{props.event.contactInfo?.includes('@') ?
						<TouchableOpacity  onPress={() => Linking.openURL(`mailto:${props.event.contactInfo}`)} style={{marginLeft: 5}}>
							<Ionicons name={'mail'} color={COLORS.GOLD} size={20}/>
						</TouchableOpacity>
					:
						<View style={{flexDirection: 'row'}}>
							<TouchableOpacity  onPress={() => Linking.openURL(`tel:${props.event.contactInfo}`)} style={{marginLeft: 5}}>
								<Ionicons name={'call'} color={COLORS.GOLD} size={20} />
							</TouchableOpacity>
							<TouchableOpacity  onPress={() => Linking.openURL(`sms:${props.event.contactInfo}`)} style={{marginLeft: 10}}>
								<Ionicons name={'chatbubble'} color={COLORS.GOLD} size={20} />
							</TouchableOpacity>
						</View>
					}
				</View>
			</View>
		</View>

		<View style={{...styles.overviewRow, marginTop: 10}}>
			<View>
				<View style={styles.textBubble}><Text style={globalStyles.textInput}>LOCATION</Text></View>
				<View style={{flexDirection: 'row', alignItems: 'center'}}>
					<Text style={globalStyles.textInput}>{props.event.location}</Text>
					<TouchableOpacity onPress={() => openLocationInMaps(props.event.location)} style={{flexDirection: 'row', alignItems: 'center'}}>
						<Ionicons name={'navigate'} color={COLORS.GOLD} size={20} style={{marginLeft: 5}}/>
					</TouchableOpacity>
				</View>
			</View>
			<DetailItem label={'SHOP'} text={props.event.shop as string}/>

			{props.event.startDate != props.event.endDate && <DetailItem label={'MULTI-DAY'} text={
				(new Date(dateToLocalTrunc(props.event.startDate)).toLocaleDateString('en-US', {timeZone: 'UTC', month: '2-digit', day: '2-digit'})) + '-' +
				(new Date(dateToLocalTrunc(props.event.endDate)).toLocaleDateString('en-US', {timeZone: 'UTC', month: '2-digit', day: '2-digit'}))
			}/>}
		</View>

	</View>
)


const checkQtyValid = (gearItem: Gear, qty: number, eventLocation: string) => {
	const location = gearItem.locations.find(loc => loc.location === eventLocation);
	return Boolean(qty && location && qty <= location.qty);
}

const GearListItem = React.memo(({item, index, eventLocation, gearList, setGearList, deleteGear, canEditGear}: {
	item: GearList[number], index: number, eventLocation: string, gearList: GearList,
	setGearList: (newList: GearList) => Promise<void>, deleteGear: (item: GearList[number]) => Promise<void>,
	canEditGear: boolean
}) => {
	const [currQty, setCurrQty] = useState(item.qty);
	const [editingQty, setEditingQty] = useState(false);
	const qtyValid = checkQtyValid(item.gear, currQty, eventLocation);
	const availableQty = item.gear.locations.find(loc => loc.location === eventLocation)?.qty ?? 0;

	const saveQty = async () => {
		if (!qtyValid) return;
		if (currQty === item.qty) {
			setEditingQty(false);
			return;
		}
		const newList = [...gearList];
		newList[index] = {...item, qty: currQty};
		try {
			await setGearList(newList);
			setEditingQty(false);
		} catch (error) {
			Alert.alert('Unable to update event gear', error instanceof Error ? error.message : String(error));
		}
	};

	const confirmDeleteItem = () => {
		Alert.alert('Remove equipment?', `Remove "${item.gear.name}" from this event?`, [
			{text: 'Cancel', style: 'cancel'},
			{
				text: 'Remove',
				style: 'destructive',
				onPress: async () => {
					try {
						await deleteGear(item);
					} catch (error) {
						Alert.alert('Unable to remove event gear', error instanceof Error ? error.message : String(error));
					}
				}
			}
		]);
	};

	return (
		<View>
			<View style={styles.gearRow}>
				{canEditGear ?
					<>
						<TouchableOpacity
							accessibilityRole={'button'}
							accessibilityLabel={`Remove ${item.gear.name}`}
							onPress={confirmDeleteItem}
							style={styles.rowActionButton}
						>
							<Ionicons name={'trash-outline'} color={COLORS.RED} size={20}/>
						</TouchableOpacity>
						<TouchableOpacity
							accessibilityRole={'button'}
							accessibilityLabel={editingQty ? 'Save quantity' : 'Edit quantity'}
							disabled={editingQty && !qtyValid}
							onPress={() => {
								if (editingQty) void saveQty();
								else {
									setCurrQty(item.qty);
									setEditingQty(true);
								}
							}}
							style={styles.rowActionButton}
						>
							<Ionicons name={editingQty ? 'checkmark-outline' : 'create-outline'} color={editingQty && !qtyValid ? COLORS.LIGHT_GRAY : COLORS.GOLD} size={20}/>
						</TouchableOpacity>
					</>
				:
					<View style={styles.rowActionsHeader}/>
				}
				<View style={styles.quantityColumn}>
					{editingQty && canEditGear ?
						<View style={{...globalStyles.modalField, ...styles.quantityField, borderColor: qtyValid ? COLORS.GOLD : COLORS.RED}}>
							<TextInput value={currQty.toString()} style={globalStyles.textInput} textAlign={'center'} onChangeText={text => setCurrQty(Number(text))} placeholder={'QTY'} placeholderTextColor={COLORS.LIGHT_GRAY} enterKeyHint={'done'} contextMenuHidden keyboardAppearance={'dark'} keyboardType={'number-pad'} maxLength={4} selectionColor={COLORS.GOLD}/>
						</View>
					:
						<View style={styles.quantityValueContainer}>
							<Text style={[globalStyles.textInput, styles.quantityValue]}>{item.qty}</Text>
						</View>
					}
					{!qtyValid && <Text style={styles.quantityWarning}>{`${availableQty} AVAIL\nIN ${eventLocation}`}</Text>}
				</View>
				<Text style={[globalStyles.textInput, styles.gearItemText, styles.gearRowText]}>{item.gear.name}</Text>
				<Text style={[globalStyles.textInput, styles.priceColumn, styles.gearRowText]}>{`$${item.gear.rentalCost}`}</Text>
				<Text style={[globalStyles.textInput, styles.totalColumn, styles.gearRowText]}>{`$${item.gear.rentalCost * (editingQty && canEditGear ? currQty : item.qty)}`}</Text>
			</View>
		</View>
	)
});

const GearListComp = (props: {
	name: string, gearList: GearList, eventLocation: string,
	setGearList: (newList: GearList) => Promise<void>, deleteGear: (item: GearList[number]) => Promise<void>,
	canEditGear: boolean
}) => {
	const renderGearItem = useCallback(({item, index}: {item: GearList[number], index: number}) => (
		<GearListItem item={item} index={index} eventLocation={props.eventLocation} gearList={props.gearList} setGearList={props.setGearList} deleteGear={props.deleteGear} canEditGear={props.canEditGear}/>
	), [props.canEditGear, props.deleteGear, props.eventLocation, props.gearList, props.setGearList]);

	return(
		<View style={styles.gearCategory}>
			<FlatList
				data={props.gearList}
				scrollEnabled={false}
				keyExtractor={(item, index) => `${item.gear.key}-${index}`}
				initialNumToRender={8}
				maxToRenderPerBatch={8}
				windowSize={5}
				renderItem={renderGearItem}
				
				ListHeaderComponent={() =>
					<View style={[styles.gearRow, styles.gearHeader]}>
						<Text style={[styles.rowActionsHeader, styles.gearCategoryHeader]}>{props.name}</Text>
						<Text style={[globalStyles.textInput, styles.quantityHeader]}>QTY</Text>
						<Text style={[globalStyles.textInput, styles.gearItemText]}>ITEM</Text>
						<Text style={[globalStyles.textInput, styles.priceColumn]}>EACH</Text>
						<Text style={[globalStyles.textInput, styles.totalColumn]}>TOTAL</Text>
					</View>
				}
			/>
		</View>	
	)
}

const StatusView = (props: {event: Event}) => {
	const statusListRef = useRef<FlatList<STATUS> | null>(null);
	const [listWidth, setListWidth] = useState(0);
	const statusStep = props.event.status.step;
	const previousStatusStep = useRef(statusStep);
	const leadingPadding = Math.max(0, (listWidth - 120) / 2);
	const trailingPadding = Math.max(0, (listWidth - 100) / 2);

	useEffect(() => {
		if (previousStatusStep.current === statusStep) return;
		previousStatusStep.current = statusStep;
		statusListRef.current?.scrollToIndex({index: statusStep, animated: true, viewPosition: 0.5});
	}, [statusStep]);

	return (
		<FlatList
			ref={statusListRef}
			data={Object.values(STATUS)}
			renderItem={({item}) => (
				<View style={{alignContent: 'center', margin: 10, marginTop: 20, marginBottom: 25, marginLeft: item.step == 0 ? 0 : 10, width: item.step == 6 ? 80 : 110}}>
					<View style={{flexDirection: 'row', opacity: item.step <= props.event.status.step ? 1 : .5}}>
						<View style={{...styles.progressBubble, backgroundColor: item.color}}/>
						{item.step != 6 && <Ionicons name={'chevron-forward-outline'} color={COLORS.WHITE} size={40}/>}
					</View>
					<Text style={globalStyles.textInput}>{item.name}</Text>
				</View>
			)}
			horizontal
			showsHorizontalScrollIndicator={false}
			initialScrollIndex={props.event.status.step ? props.event.status.step - 1 : 0}
			keyExtractor={item => item.name}
			initialNumToRender={7}
			onLayout={event => setListWidth(event.nativeEvent.layout.width)}
			contentContainerStyle={{paddingLeft: leadingPadding, paddingRight: trailingPadding}}
			getItemLayout={(_, index) => {
				const itemWidth = index === 6 ? 80 : 110;
				const itemMarginLeft = index === 0 ? 0 : 10;
				return {
					length: itemWidth + itemMarginLeft + 10,
					offset: leadingPadding + (index === 0 ? 0 : 120 + (index - 1) * 130),
					index
				};
			}}
		/>
	);
}

type StatusAction = {label: string, status: STATUS, primary?: boolean}

const getStatusActions = (status: STATUS): StatusAction[] => {
	switch (status.step) {
		case STATUS.RESERVED.step:
			return [{label: 'QUOTE', status: STATUS.QUOTED, primary: true}];
		case STATUS.QUOTED.step:
			return [
				{label: 'REQUOTE', status: STATUS.QUOTED},
				{label: 'CONFIRM', status: STATUS.CONFIRMED, primary: true}
			];
		case STATUS.CONFIRMED.step:
			return [
				{label: 'REQUOTE', status: STATUS.QUOTED},
				{label: 'OUTBOUND', status: STATUS.OUTBOUNDED, primary: true}
			];
		case STATUS.OUTBOUNDED.step:
			return [{label: 'INBOUND', status: STATUS.INBOUNDED, primary: true}];
		case STATUS.INBOUNDED.step:
			return [
				{label: 'MARK PAID', status: STATUS.PAID},
				{label: 'INVOICE', status: STATUS.INVOICED, primary: true}
			];
		case STATUS.INVOICED.step:
			return [
				{label: 'INVOICE', status: STATUS.INVOICED},
				{label: 'MARK PAID', status: STATUS.PAID, primary: true}
			];
		default:
			return [];
	}
}

const hasEventDayStarted = (event: Event) => {
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const eventDate = new Date(event.startDate);
	eventDate.setHours(0, 0, 0, 0);
	return today.getTime() >= eventDate.getTime();
}

const isStatusProgressionBlocked = (event: Event, targetStatus: STATUS) =>
	targetStatus.step > event.status.step &&
	targetStatus.step >= STATUS.INBOUNDED.step &&
	!hasEventDayStarted(event);


const EventDetail = (props: {onClose: () => void, canNavigateShowDay: (direction: -1 | 1) => boolean, onNavigateShowDay: (direction: -1 | 1) => boolean, currDate: number, techs: Technician[], gear: GearContainer, events: Event[]}) => {
	const {width: screenWidth} = useWindowDimensions();
	const [selectedEvent, setSelectedEvent] = useState(props.events[0]);
	const [expanded, setExpanded] = useState(false);
	const [statusUpdating, setStatusUpdating] = useState(false);
	const [, setGearRevision] = useState(0);
	const [inventoryCategory, setInventoryCategory] = useState<GearCategory | null>(null);
	const [eventGearCategory, setEventGearCategory] = useState<EventGearCategory | null>(null);
	const [newGearItem, setNewGearItem] = useState<Gear | null>(null);
	const [newGearQty, setNewGearQty] = useState('');
	const [addItemDropdownKey, setAddItemDropdownKey] = useState(0);
	const [addCurrentExpanded, setAddCurrentExpanded] = useState('');
	const currHeight = useRef(175)
	const animHeight = React.useRef(new Animated.Value(175)).current;
	const daySwipeOffset = useRef(new Animated.Value(0)).current;
	const pendingSwipeDirection = useRef<-1 | 1 | null>(null);
	const statusTouchActive = useRef(false);
	const eventListTouchActive = useRef(false);
	const statusUpdateActive = useRef(false);

	useEffect(() => {
		if (!props.events.length) {
			props.onClose();
			return;
		}
		setSelectedEvent(current => props.events.find(event => event.key === current.key) || props.events[0]);
	}, [props.events]);
	useEffect(() => {
		const direction = pendingSwipeDirection.current;
		if (!direction) return;

		pendingSwipeDirection.current = null;
		daySwipeOffset.setValue(direction === 1 ? screenWidth : -screenWidth);
		Animated.timing(daySwipeOffset, {toValue: 0, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true}).start();
	}, [daySwipeOffset, props.currDate, screenWidth]);

	const setEventGearList = async (category: EventGearCategory, gearList: GearList) => {
		await selectedEvent.setGear(category, gearList);
		setGearRevision(revision => revision + 1);
	};

	const deleteEventGear = async (category: EventGearCategory, item: GearList[number]) => {
		await selectedEvent.deleteGear(category, item);
		setGearRevision(revision => revision + 1);
	};

	const newGearOptions = useMemo(() => inventoryCategory
		? props.gear[inventoryCategory]
			.filter(item => item.locations.some(location => location.location === selectedEvent.shop))
			.map(item => ({key: item.name, val: item}))
		: [], [inventoryCategory, props.gear, selectedEvent.shop]);
	const numericNewGearQty = Number(newGearQty);
	const newGearQtyValid = Boolean(newGearItem && checkQtyValid(newGearItem, numericNewGearQty, selectedEvent.shop));
	const canAddGear = Boolean(eventGearCategory && newGearQtyValid);

	const addSelectedGear = async () => {
		if (!newGearItem || !inventoryCategory || !eventGearCategory || !newGearQtyValid) return;
		try {
			await setEventGearList(eventGearCategory, [
				...selectedEvent.getGear(eventGearCategory, props.gear),
				{qty: numericNewGearQty, gear: newGearItem}
			]);
			setNewGearItem(null);
			setNewGearQty('');
			setAddItemDropdownKey(key => key + 1);
		} catch (error) {
			Alert.alert('Unable to add event gear', error instanceof Error ? error.message : String(error));
		}
	};

	const updateSelectedEventStatus = async (action: string, status: STATUS) => {
		if (statusUpdateActive.current) return;
		if (isStatusProgressionBlocked(selectedEvent, status)) {
			Alert.alert('Action unavailable', 'INBOUND and later status changes are available on the event day.');
			return;
		}

		statusUpdateActive.current = true;
		setStatusUpdating(true);
		console.log(`Event action: ${action} for "${selectedEvent.name}" (status -> ${status.name})`);
		try {
			await selectedEvent.setStatus(status);
		} catch (error) {
			Alert.alert('Unable to update event status', error instanceof Error ? error.message : String(error));
		} finally {
			statusUpdateActive.current = false;
			setStatusUpdating(false);
		}
	};

	const confirmDeleteSelectedEvent = () => {
		Alert.alert('Delete event?', `Delete "${selectedEvent.name}"? This cannot be undone.`, [
			{text: 'Cancel', style: 'cancel'},
			{
				text: 'Delete',
				style: 'destructive',
				onPress: async () => {
					try {
						await selectedEvent.delete();
						const remainingEvents = props.events.filter(event => event.key !== selectedEvent.key);
						if (remainingEvents.length === 0) props.onClose();
						else setSelectedEvent(remainingEvents[0]);
					} catch (error) {
						Alert.alert('Unable to delete event', error instanceof Error ? error.message : String(error));
					}
				}
			}
		]);
	};

	const panResponder = PanResponder.create({
		onStartShouldSetPanResponder: (evt) => evt.nativeEvent.locationY < 15 && !statusTouchActive.current && !eventListTouchActive.current,
		onMoveShouldSetPanResponder: (_, gestureState) => {
			const direction = gestureState.dx < 0 ? 1 : -1;
			return expanded && props.canNavigateShowDay(direction) && !statusTouchActive.current && !eventListTouchActive.current && Math.abs(gestureState.dx) > 20 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
		},
		onPanResponderMove: (_, gestureState) => {
			if (expanded && Math.abs(gestureState.dx) > Math.abs(gestureState.dy)) return;
			Animated.spring(animHeight, {toValue: currHeight.current - gestureState.dy, tension: 20, useNativeDriver: false}).start();
		},
		onPanResponderRelease: (_, gestureState) => {
			if (expanded && Math.abs(gestureState.dx) > Math.abs(gestureState.dy)) {
				if (Math.abs(gestureState.dx) > 50) {
					const direction = gestureState.dx < 0 ? 1 : -1;
					if (!props.canNavigateShowDay(direction)) return;
					Animated.timing(daySwipeOffset, {
						toValue: direction === 1 ? -screenWidth : screenWidth,
						duration: 120,
						easing: Easing.out(Easing.cubic),
						useNativeDriver: true
					}).start(({finished}) => {
						if (!finished) return;
						pendingSwipeDirection.current = direction;
						if (!props.onNavigateShowDay(direction)) {
							pendingSwipeDirection.current = null;
							Animated.timing(daySwipeOffset, {toValue: 0, duration: 120, easing: Easing.out(Easing.cubic), useNativeDriver: true}).start();
						}
					});
				}
				return;
			}

			currHeight.current -= gestureState.dy;
			if (currHeight.current > 300) {
				Animated.spring(animHeight, {toValue: 525, tension: 20, useNativeDriver: false}).start();
				currHeight.current = 525;
				setExpanded(true);
			} else if (currHeight.current < 100 && !expanded) {
				Animated.spring(animHeight, {toValue: 10, tension: 20, useNativeDriver: false}).start();
				currHeight.current = 175;
				props.onClose();
			} else {
				Animated.spring(animHeight, {toValue: 175, tension: 20, useNativeDriver: false}).start();
				currHeight.current = 175;
				setExpanded(false)
			}
		}
	});

	const statusActions = getStatusActions(selectedEvent.status);
	const hasBlockedStatusActions = statusActions.some(action => isStatusProgressionBlocked(selectedEvent, action.status));
	const canEditEventGear = selectedEvent.status.step < STATUS.INVOICED.step;

	return (
			<Animated.View style={{...styles.swipeWrapper, transform: [{translateX: daySwipeOffset}]}}>
				<Animated.View style={{...styles.container, height: animHeight}} {...panResponder.panHandlers}>
				<View style={styles.handle}/>				
				<View>
					<View style={styles.tabContainer}>
						<View style={{...styles.tab, borderBottomWidth: 1, backgroundColor: COLORS.GOLD, marginTop: 5, height: 30}}>
							<Text style={globalStyles.textInput}>{new Date(props.currDate).toLocaleDateString('en-US', {month: 'short', day: 'numeric'})}</Text>
						</View>
						<FlatList
							data={props.events}
							keyExtractor={item => item.key}
							renderItem={({item}) =>
								<TouchableOpacity onPress={() => setSelectedEvent(item)}>
									<View style={{...styles.tab, borderBottomWidth: item == selectedEvent ? 0 : 1}}>
										<Text style={globalStyles.textInput}>{item.name}</Text>
									</View>
								</TouchableOpacity>
							}
							horizontal
							showsHorizontalScrollIndicator={false}
							style={{alignSelf: 'center', flex: 1}}
							initialNumToRender={5}
							maxToRenderPerBatch={5}
							windowSize={3}
							onTouchStart={() => {eventListTouchActive.current = true;}}
							onTouchEnd={() => {eventListTouchActive.current = false;}}
							onTouchCancel={() => {eventListTouchActive.current = false;}}
						/>
						<TouchableOpacity onPress={confirmDeleteSelectedEvent} style={styles.deleteEventButton}>
							<Ionicons name={'trash-outline'} color={COLORS.RED} size={24}/>
						</TouchableOpacity>
					</View>
				</View>

				<View style={{flex: 1}}>
					<ScrollView pagingEnabled={!expanded} showsVerticalScrollIndicator={false}>
						<DetailOverview event={selectedEvent}/>

						<View
							onTouchStart={() => {statusTouchActive.current = true;}}
							onTouchEnd={() => {statusTouchActive.current = false;}}
							onTouchCancel={() => {statusTouchActive.current = false;}}
						>
							<StatusView event={selectedEvent}/>
						</View>

						<View style={styles.statusActions}>
							{statusActions.map(action => {
								const actionBlocked = isStatusProgressionBlocked(selectedEvent, action.status);
								return (
									<TouchableOpacity
										key={action.label}
										accessibilityRole={'button'}
										disabled={statusUpdating || actionBlocked}
										onPress={() => updateSelectedEventStatus(action.label, action.status)}
										style={[
											styles.statusActionButton,
											action.primary ? styles.primaryStatusAction : styles.secondaryStatusAction,
											(statusUpdating || actionBlocked) && styles.disabledStatusAction
										]}
									>
										<Text style={globalStyles.textInput}>{action.label}</Text>
									</TouchableOpacity>
								);
							})}
						</View>
						{hasBlockedStatusActions && <Text style={styles.statusActionHint}>INBOUND AND LATER AVAILABLE ON EVENT DAY</Text>}

						{expanded &&
							<View style={{margin: 10}}>
								{EVENT_GEAR_CATEGORY_KEYS.map(category =>
									<GearListComp
										key={category}
										name={category}
										gearList={selectedEvent.getGear(category, props.gear)}
										eventLocation={selectedEvent.shop}
										setGearList={newList => setEventGearList(category, newList)}
										deleteGear={item => deleteEventGear(category, item)}
										canEditGear={canEditEventGear}
									/>
								)}
								{canEditEventGear &&
									<View style={styles.addGearContainer}>
										<Text style={styles.gearCategoryTitle}>ADD EQUIPMENT</Text>
										<Text style={styles.addGearLabel}>ADD TO CATEGORY</Text>
										<Radio
											data={EVENT_GEAR_CATEGORY_KEYS.map(category => ({key: category, val: category}))}
											defaultOption={{key: '', val: null}}
											onSelect={item => setEventGearCategory(item.val as EventGearCategory)}
											style={styles.eventGearCategoryRadio}
										/>
										<Dropdown
											data={STD_OPTIONS.containers}
											onSelect={item => {
												setInventoryCategory(item.val as GearCategory);
												setNewGearItem(null);
												setNewGearQty('');
												setAddItemDropdownKey(key => key + 1);
											}}
											placeholderText={'CATEGORY'}
											style={styles.addGearDropdown}
											searchEnabled={false}
											expandLogic
											name={'ADD INVENTORY CATEGORY'}
											onExpand={setAddCurrentExpanded}
											currentExpanded={addCurrentExpanded}
											virtualized={false}
										/>
										<View style={styles.addGearRow}>
											<Dropdown
												key={`${inventoryCategory || 'NO CATEGORY'}-${addItemDropdownKey}`}
												isDisabled={!inventoryCategory}
												data={newGearOptions}
												onSelect={item => setNewGearItem(item.val as Gear)}
												placeholderText={'ITEM'}
												style={styles.newGearItemDropdown}
												searchEnabled
												expandLogic
												name={'ADD EVENT GEAR ITEM'}
												onExpand={setAddCurrentExpanded}
												currentExpanded={addCurrentExpanded}
												virtualized={false}
											/>
											<View style={styles.newGearQuantityColumn}>
												<View style={[globalStyles.modalField, styles.newGearQuantity, {borderColor: newGearItem && newGearQty.length > 0 && !newGearQtyValid ? COLORS.RED : COLORS.GOLD}]}>
													<TextInput
														value={newGearQty}
														style={[globalStyles.textInput, styles.newGearQuantityInput]}
														textAlign={'center'}
														onChangeText={setNewGearQty}
														placeholder={'QTY'}
														placeholderTextColor={COLORS.LIGHT_GRAY}
														enterKeyHint={'done'}
														contextMenuHidden
														keyboardAppearance={'dark'}
														keyboardType={'number-pad'}
														maxLength={4}
														selectionColor={COLORS.GOLD}
													/>
												</View>
												{newGearItem && newGearQty.length > 0 && !newGearQtyValid &&
													<Text style={[styles.quantityWarning, styles.newGearQuantityWarning]}>
														{`${newGearItem.locations.find(location => location.location === selectedEvent.shop)?.qty ?? 0} AVAIL\nIN ${selectedEvent.shop}`}
													</Text>
												}
											</View>
											<TouchableOpacity
												accessibilityRole={'button'}
												disabled={!canAddGear}
												onPress={addSelectedGear}
												style={[styles.addGearButton, !canAddGear && styles.disabledAddGearButton]}
											>
												<Text style={globalStyles.textInput}>ADD</Text>
											</TouchableOpacity>
										</View>
									</View>
								}
							</View>
						}
					</ScrollView>
				</View>
				</Animated.View>
			</Animated.View>
	)
}

const styles = StyleSheet.create({
  swipeWrapper: {
		position: 'absolute',
		bottom: 110,
		right: 0,
		left: 0,
		margin: 8
	},

  container: {
		...globalStyles.border,
		backgroundColor: COLORS.GRAY,
		padding: 5
	},

	tabContainer: {
		height: 40,
		flexDirection: 'row'
	},

	tab: {
		...globalStyles.border,
		borderBottomLeftRadius: 0,
		borderBottomRightRadius: 0,
		padding: 5
	},

	deleteEventButton: {
		alignSelf: 'center',
		paddingHorizontal: 4
	},

	statusActions: {
		flexDirection: 'row',
		justifyContent: 'center',
		marginHorizontal: 10,
		marginBottom: 10
	},

	statusActionHint: {
		color: COLORS.LIGHT_GRAY,
		fontSize: 12,
		textAlign: 'center',
		marginHorizontal: 10,
		marginBottom: 8
	},

	statusActionButton: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		minHeight: 40,
		marginHorizontal: 5,
		paddingHorizontal: 8,
		borderRadius: 8
	},

	primaryStatusAction: {
		backgroundColor: COLORS.GOLD,
		borderColor: COLORS.GOLD,
		borderWidth: 2
	},

	secondaryStatusAction: {
		backgroundColor: COLORS.BLACK,
		borderColor: COLORS.GOLD,
		borderWidth: 2
	},

	disabledStatusAction: {
		opacity: 0.5
	},

	handle: {
		height: 5,
		width: 180,
		backgroundColor: COLORS.LIGHT_GRAY,
		borderRadius: 5,
		alignSelf: 'center',
		marginBottom: 3
	},

	progressBubble: {
		height: 40,
		width: 40,
		borderColor: COLORS.WHITE,
		borderRadius: 20,
		borderWidth: 5,
		margin: 'auto',
		marginBottom: 8
	},

	overviewRow: {
		flexDirection: 'row',
		justifyContent: 'space-around',
		padding: 5
	},

	textBubble: {
		backgroundColor: COLORS.GOLD,
		height: 20,
		borderRadius: 10,
		padding: 2,
		paddingLeft: 4,
		paddingRight: 4,
		margin: 'auto',
		marginBottom: 5
  },

	gearCategory: {
		marginBottom: 16
	},

	gearCategoryTitle: {
		color: COLORS.WHITE,
		fontSize: 16,
		fontWeight: 'bold',
		borderBottomColor: COLORS.GOLD,
		borderBottomWidth: 1,
		paddingBottom: 5,
		marginBottom: 6
	},

	gearRow: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		minHeight: 44
	},

	gearHeader: {
		borderBottomColor: COLORS.WEAK_BROWN,
		borderBottomWidth: 1,
		marginBottom: 3
	},

	quantityColumn: {
		width: 60,
		alignItems: 'center'
	},

	quantityHeader: {
		width: 60,
		textAlign: 'center'
	},

	rowActionsHeader: {
		width: 56
	},

	gearCategoryHeader: {
		color: COLORS.GOLD,
		fontSize: 16,
		fontWeight: 'bold',
		alignSelf: 'center',
		textAlign: 'center',
		borderRightWidth: 1,
		borderRightColor: COLORS.GOLD,
		paddingRight: 3
	},

	rowActionButton: {
		width: 28,
		height: 38,
		alignItems: 'center',
		justifyContent: 'center'
	},

	quantityValue: {
		width: 60,
		textAlign: 'center'
	},

	quantityValueContainer: {
		width: 60,
		height: 38,
		justifyContent: 'center'
	},

	quantityField: {
		width: 60,
		height: 38,
		margin: 0,
		padding: 4
	},

	gearItemText: {
		flex: 1,
		marginHorizontal: 3,
		marginVertical: 2,
		minWidth: 80
	},

	gearRowText: {
		alignSelf: 'flex-start',
		marginVertical: 0,
		marginTop: 9
	},

	priceColumn: {
		width: 54,
		textAlign: 'right'
	},

	totalColumn: {
		width: 60,
		textAlign: 'right'
	},

	quantityWarning: {
		color: COLORS.RED,
		fontSize: 10,
		lineHeight: 12,
		textAlign: 'center',
		marginTop: 2
	},

	addGearContainer: {
		borderTopColor: COLORS.GOLD,
		borderTopWidth: 1,
		marginTop: 6,
		paddingTop: 10
	},

	addGearLabel: {
		color: COLORS.LIGHT_GRAY,
		fontSize: 12,
		fontWeight: 'bold',
		marginTop: 8,
		marginBottom: 2
	},

	addGearDropdown: {
		width: '100%',
		margin: 0,
		marginTop: 4
	},

	eventGearCategoryRadio: {
		alignSelf: 'flex-start',
		marginVertical: 4
	},

	addGearRow: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		marginTop: 8
	},

	newGearItemDropdown: {
		flex: 1,
		margin: 0,
		marginRight: 6
	},

	newGearQuantity: {
		width: 72,
		height: 40,
		margin: 0,
		marginRight: 6,
		padding: 4
	},

	newGearQuantityInput: {
		width: '100%'
	},

	newGearQuantityColumn: {
		alignItems: 'center',
		marginRight: 6
	},

	newGearQuantityWarning: {
		width: 68
	},

	addGearButton: {
		minWidth: 54,
		alignItems: 'center',
		justifyContent: 'center',
		height: 40,
		paddingHorizontal: 8,
		backgroundColor: COLORS.GOLD,
		borderRadius: 5
	},

	disabledAddGearButton: {
		backgroundColor: COLORS.LIGHT_GRAY
	}
});

export default EventDetail;