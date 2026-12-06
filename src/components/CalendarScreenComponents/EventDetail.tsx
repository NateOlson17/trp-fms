import React, { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View, Text, TouchableOpacity, ScrollView, Animated, PanResponder, TextInput } from 'react-native';
import * as Linking from 'expo-linking';

import Ionicons from '@expo/vector-icons/Ionicons';

import type Technician from '@/src/models/Technician';
import Gear, { GearContainer } from '@/src/models/Gear';
import Event, { STATUS, GearList } from '@/src/models/Event';

import Dropdown from '@/src/components/Dropdown';

import globalStyles, { checkObjEqual, COLORS, dateToLocalTrunc, KeyVal } from '@/src/globals';


const DetailItem = (props: {label: string, text: string}) => (
	<View>
		<View style={styles.textBubble}><Text style={globalStyles.textInput}>{props.label}</Text></View>
		<Text style={globalStyles.textInput}>{props.text}</Text>
	</View> 
)

const DetailOverview = (props: {event: Event}) => (
	<View>
		<View style={styles.overviewRow}>
			<View>
				<View style={styles.textBubble}><Text style={globalStyles.textInput}>STATUS</Text></View>
				<View style={{...styles.textBubble, backgroundColor: props.event.status.color, marginBottom: 0}}><Text style={globalStyles.textInput}>{props.event.status.name}</Text></View>
			</View>

			<DetailItem label={'MANAGER'} text={props.event.getManager().name as string}/>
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
			<DetailItem label={'LOCATION'} text={props.event.location as string}/>
			<DetailItem label={'SHOP'} text={props.event.shop as string}/>

			{props.event.startDate != props.event.endDate && <DetailItem label={'MULTI-DAY'} text={
				(new Date(dateToLocalTrunc(props.event.startDate)).toLocaleDateString('en-US', {timeZone: 'UTC', month: '2-digit', day: '2-digit'})) + '-' +
				(new Date(dateToLocalTrunc(props.event.endDate)).toLocaleDateString('en-US', {timeZone: 'UTC', month: '2-digit', day: '2-digit'}))
			}/>}
		</View>

		<View style={styles.overviewRow}>
			<DetailItem label={'QUOTED'} text={props.event.dateQuoted ? new Date(dateToLocalTrunc(props.event.dateQuoted)).toLocaleDateString('en-US', {timeZone: 'UTC', month: '2-digit', day: '2-digit'}) : 'NO'}/>
			<DetailItem label={'CONFIRMED'} text={props.event.dateConfirmed ? new Date(dateToLocalTrunc(props.event.dateConfirmed)).toLocaleDateString('en-US', {timeZone: 'UTC', month: '2-digit', day: '2-digit'}) : 'NO'}/>
			<DetailItem label={'INVOICED'} text={props.event.dateInvoiced ? new Date(dateToLocalTrunc(props.event.dateInvoiced)).toLocaleDateString('en-US', {timeZone: 'UTC', month: '2-digit', day: '2-digit'}) : 'NO'}/>
			<DetailItem label={'CONFIRMED'} text={props.event.datePaid ? new Date(dateToLocalTrunc(props.event.datePaid)).toLocaleDateString('en-US', {timeZone: 'UTC', month: '2-digit', day: '2-digit'}) : 'NO'}/>
		</View>
	</View>
)


const checkQtyValid = (gearItem: Gear, qty: number, eventLocation: string) => {
	const location = gearItem.locations.find(loc => loc.location === eventLocation);
	return Boolean(qty && location && qty <= location.qty);
}

const GearListItem = React.memo(({item, index, availableGear, eventLocation, gearList, setGearList, currentExpanded, setCurrentExpanded}: {
	item: GearList[number], index: number, availableGear: KeyVal[], eventLocation: string, gearList: GearList,
	setGearList: (newList: GearList) => void, currentExpanded: string, setCurrentExpanded: (name: string) => void
}) => {
	const [currQty, setCurrQty] = useState(item.qty);
	const [currGear, setCurrGear] = useState(item.gear);
	const qtyValid = checkQtyValid(currGear, currQty, eventLocation);
	const availableQty = currGear.locations.find(loc => loc.location === eventLocation)?.qty ?? 0;

	return (
		<View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
			<View>
				<View style={{...globalStyles.modalField, ...globalStyles.modalFieldSize, borderColor: qtyValid ? COLORS.GOLD : COLORS.RED}}>
					<TextInput value={currQty.toString()} style={{...globalStyles.textInput, ...globalStyles.modalFieldSize}} textAlign={'center'} onChangeText={text => setCurrQty(Number(text))} placeholder={'QTY'} placeholderTextColor={COLORS.LIGHT_GRAY} enterKeyHint={'done'} contextMenuHidden keyboardAppearance={'dark'} keyboardType={'number-pad'} maxLength={4} selectionColor={COLORS.GOLD}/>
				</View>
				{!qtyValid && <Text style={{color: COLORS.RED}}>{`${availableQty} AVAIL IN ${eventLocation}`}</Text>}
			</View>
			<Dropdown data={availableGear} onSelect={selected => setCurrGear(selected.val as Gear)} placeholderText={'ITEM'} style={globalStyles.dropdown} searchEnabled expandLogic name={'GEAR' + index} onExpand={setCurrentExpanded} currentExpanded={currentExpanded}/>
			{(!checkObjEqual(currGear, item.gear) || currQty !== item.qty) && qtyValid &&
				<TouchableOpacity style={styles.textBubble} onPress={() => {
					const newList = [...gearList];
					newList[index] = {qty: currQty, gear: currGear};
					setGearList(newList);
				}}><Text style={globalStyles.textInput}>UPDATE</Text></TouchableOpacity>
			}
			<Text style={globalStyles.textInput}>{'$' + currGear.rentalCost}</Text>
			<Text style={globalStyles.textInput}>{'$' + (currGear.rentalCost * currQty)}</Text>
		</View>
	)
});

const GearListComp = (props: {name: string, gear: Gear[], gearList: GearList, eventLocation: string, setGearList: (newList: GearList) => void}) => {
	const [currentExpanded, setCurrentExpanded] = useState('');
	const availableGear = useMemo(() => props.gear.filter(g => g.locations.some(loc => loc.location === props.eventLocation)).map(g => ({key: g.name, val: g})), [props.eventLocation, props.gear]);
	const renderGearItem = useCallback(({item, index}: {item: GearList[number], index: number}) => (
		<GearListItem item={item} index={index} availableGear={availableGear} eventLocation={props.eventLocation} gearList={props.gearList} setGearList={props.setGearList} currentExpanded={currentExpanded} setCurrentExpanded={setCurrentExpanded}/>
	), [availableGear, currentExpanded, props.eventLocation, props.gearList, props.setGearList]);

	return(
		<View>
			<Text style={globalStyles.textInput}>{props.name}</Text>
			<FlatList
				data={props.gearList}
				scrollEnabled={false}
				keyExtractor={(item, index) => `${item.gear.key}-${index}`}
				initialNumToRender={8}
				maxToRenderPerBatch={8}
				windowSize={5}
				renderItem={renderGearItem}
				
				ListHeaderComponent={() => 
					<View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
						<Text style={globalStyles.textInput}>QTY</Text>
						<Text style={globalStyles.textInput}>ITEM</Text>
						<Text style={globalStyles.textInput}>EACH</Text>
						<Text style={globalStyles.textInput}>TOTAL</Text>
					</View>
				}
				
				ListFooterComponent={() => {
					const [currQty, setCurrQty] = useState(NaN);
					const [currGear, setCurrGear] = useState<Gear | null>(null);

					return(
						<View style={{flexDirection: 'row'}}>
							<View>
								<View style={{...globalStyles.modalField, ...globalStyles.modalFieldSize, marginLeft: 0, borderColor: currGear && !checkQtyValid(currGear, currQty, props.eventLocation) ? COLORS.RED : COLORS.GOLD}}>
									<TextInput
										value={currQty ? currQty.toString() : ''}
										style={{...globalStyles.textInput, ...globalStyles.modalFieldSize}}
										textAlign={'center'}
										onChangeText={text => setCurrQty(Number(text))}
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

								{currGear && 
									(!checkQtyValid(currGear, currQty, props.eventLocation) ?
										<Text style={{color: COLORS.RED}}>{`  ${currGear.locations.filter(loc => loc.location == props.eventLocation).length ? currGear.locations.filter(loc => loc.location == props.eventLocation)[0].qty : 0} AVAIL\n   IN ${props.eventLocation}`}</Text>
									:
										<TouchableOpacity onPress={() => props.setGearList([...props.gearList, {qty: currQty, gear: currGear}])} style={{...styles.textBubble, marginRight: 20}}>
											<Text style={globalStyles.textInput}>ADD</Text>
										</TouchableOpacity>
									)
								}
							</View>

							<Dropdown
								data={availableGear} 
								onSelect={(item: KeyVal) => setCurrGear(item.val)}
								placeholderText={'ITEM'}
								style={globalStyles.dropdown}
								searchEnabled
								expandLogic
								name={'GEAR NEW'}
								onExpand={name => setCurrentExpanded(name)}
								currentExpanded={currentExpanded}
							/>

							{currGear && <Text style={globalStyles.textInput}>{'$' + currGear.rentalCost}</Text>}
							{currGear && currQty && <Text style={globalStyles.textInput}>{'$' + (currGear.rentalCost * currQty)}</Text>}
						</View>
					)
				}}
			/>
		</View>	
	)
}

const StatusView = (props: {event: Event}) => (
	<FlatList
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
		getItemLayout={(data, index) => ({length: 110, offset: index * 110, index})}
	/>
)


const EventDetail = (props: {onClose: () => void, currDate: number, techs: Technician[], gear: GearContainer, events: Event[]}) => {
	const [selectedEvent, setSelectedEvent] = useState(props.events[0]);
	const [expanded, setExpanded] = useState(false);
	const currHeight = useRef(175)
	const animHeight = React.useRef(new Animated.Value(175)).current;

	const getEventGearList = (category: keyof GearContainer): GearList =>
		selectedEvent.gear.reduce<GearList>((gearList, eventGear) => {
			const gear = props.gear[category].find(item => item.key === eventGear.key);
			if (gear) gearList.push({qty: eventGear.qty, gear});
			return gearList;
		}, []);

	const updateEventGearList = (category: keyof GearContainer, gearList: GearList) => {
		const categoryGearKeys = new Set(props.gear[category].map(item => item.key));
		selectedEvent.setGear([
			...selectedEvent.gear.filter(item => !categoryGearKeys.has(item.key)),
			...gearList.map(item => ({qty: item.qty, key: item.gear.key}))
		]);
	};

	const panResponder = PanResponder.create({
		onStartShouldSetPanResponder: (evt) => (evt.nativeEvent.locationY < 15),
		onPanResponderMove: (_, gestureState) => Animated.spring(animHeight, {toValue: currHeight.current - gestureState.dy, tension: 20, useNativeDriver: false}).start(),
		onPanResponderRelease: (_, gestureState) => {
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

	return (
			<Animated.View style={{...styles.container, height: animHeight}} {...panResponder.panHandlers}>
				<View style={styles.handle}/>				
				<View style={styles.tabContainer}>
					<View style={{...styles.tab, borderBottomWidth: 1, backgroundColor: COLORS.GOLD, marginTop: 5, height: 30}}>
						<Text style={globalStyles.textInput}>{new Date(props.currDate).toLocaleDateString('en-US', {timeZone: 'UTC', month: 'short', day: 'numeric'})}</Text>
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
						style={{alignSelf: 'center'}}
						initialNumToRender={5}
						maxToRenderPerBatch={5}
						windowSize={3}
					/>
				</View>

				<ScrollView pagingEnabled={!expanded} showsVerticalScrollIndicator={false}>
					<DetailOverview event={selectedEvent}/>

					<StatusView event={selectedEvent}/>
					
					{expanded && 
						<View style={{margin: 10}}>
							<GearListComp name={'SHOW CONTROL EQUIPMENT'} gear={props.gear.showControl} gearList={getEventGearList('showControl')} eventLocation={selectedEvent.shop} setGearList={newList => updateEventGearList('showControl', newList)}/>				
							<GearListComp name={'LX EQUIPMENT'} gear={props.gear.lxFixtures} gearList={getEventGearList('lxFixtures')} eventLocation={selectedEvent.shop} setGearList={newList => updateEventGearList('lxFixtures', newList)}/>
							<GearListComp name={'LASER EQUIPMENT'} gear={props.gear.laserFixtures} gearList={getEventGearList('laserFixtures')} eventLocation={selectedEvent.shop} setGearList={newList => updateEventGearList('laserFixtures', newList)}/>
							<GearListComp name={'INFRASTRUCTURE'} gear={props.gear.infrastructure} gearList={getEventGearList('infrastructure')} eventLocation={selectedEvent.shop} setGearList={newList => updateEventGearList('infrastructure', newList)}/>
							<GearListComp name={'SFX EQUIPMENT'} gear={props.gear.sfx} gearList={getEventGearList('sfx')} eventLocation={selectedEvent.shop} setGearList={newList => updateEventGearList('sfx', newList)}/>
							<GearListComp name={'CABLE'} gear={props.gear.cable} gearList={getEventGearList('cable')} eventLocation={selectedEvent.shop} setGearList={newList => updateEventGearList('cable', newList)}/>
						</View>
					}
				</ScrollView>
			</Animated.View>
	)
}

const styles = StyleSheet.create({
  container: {
		...globalStyles.border,
		backgroundColor: COLORS.GRAY,
		position: 'absolute',
		bottom: 110,
		right: 0,
		left: 0,
		margin: 8,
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
  }
});

export default EventDetail;